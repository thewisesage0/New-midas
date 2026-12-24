import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, Check, CircleHelp, Copy, LogOut, MessageCircle, MoreHorizontal, Send, Smile, Users, Wifi, WifiOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";
import { coverUrl } from "@/lib/books";
import { functionError } from "@/lib/function-error";

const db = supabase as any;

const EMOJIS = ["😀","😂","🥹","😊","😍","🥰","😘","😉","😏","🤭","😳","🙈","😢","😭","😤","😡","😱","🤔","🙄","😴","❤️","💔","🔥","✨","👀","👍","👎","🙏","👏","💀","🎉","🌹"];

const handle = (character: { name: string }) => character.name.replace(/\s+/g, "_");

/** The first character tagged in a message, by full name, first name or slug. */
function taggedCharacter<T extends { name: string; slug: string }>(text: string, characters: T[]) {
  for (const [, tag] of text.matchAll(/@([a-zA-Z0-9_-]+)/g)) {
    const wanted = tag.toLowerCase();
    const found = characters.find(c => [handle(c), c.name.split(/\s+/)[0], c.slug].some(name => name.toLowerCase() === wanted));
    if (found) return found;
  }
  return undefined;
}

type Person = { id: string; username: string; display_name: string; avatar_path: string | null };
type Character = { id: string; name: string; slug: string; role_label: string; avatar_path: string | null };
type ChatMessage = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  role: "reader" | "author" | "character";
  text: string;
  createdAt: string;
};

function publicAvatar(path: string | null | undefined) {
  if (!path) return "";
  return db.storage.from("reader-avatars").getPublicUrl(path).data.publicUrl as string;
}

function timeLabel(value: string) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function renderMessageText(text: string) {
  const parts = text.split(/(@[a-zA-Z0-9_-]+)/g);
  return parts.map((part, index) => part.startsWith("@")
    ? <span key={index} className="font-semibold underline underline-offset-2">{part}</span>
    : <span key={index}>{part}</span>);
}

function ReaderRoom() {
  const { user, profile, signOut } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [onlineIds, setOnlineIds] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [typingName, setTypingName] = useState("");
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const channelRef = useRef<any>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadPeople = useCallback(async () => {
    const [{ data: readers }, { data: storyPeople }] = await Promise.all([
      db.from("profiles").select("id,username,display_name,avatar_path").order("username").limit(150),
      db.from("ai_characters").select("id,name,slug,role_label,avatar_path").eq("is_active", true).order("sort_order"),
    ]);
    setPeople((readers ?? []) as Person[]);
    setCharacters((storyPeople ?? []) as Character[]);
  }, []);

  useEffect(() => {
    void loadPeople();
  }, [loadPeople]);

  const addMessage = useCallback((incoming: ChatMessage) => {
    setMessages(current => current.some(message => message.id === incoming.id) ? current : [...current, incoming].slice(-160));
  }, []);

  // Fetch profiles for anyone who joined after the first load.
  useEffect(() => {
    const missing = onlineIds.filter(id => !people.some(person => person.id === id));
    if (!missing.length) return;
    db.from("profiles").select("id,username,display_name,avatar_path").in("id", missing)
      .then(({ data }: { data: Person[] | null }) => {
        if (data?.length) setPeople(current => [...current, ...data.filter(person => !current.some(item => item.id === person.id))]);
      });
  }, [onlineIds, people]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const channel = supabase.channel("yakira-reader-room", {
      config: { private: true, presence: { key: user.id } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "reader-message" }, ({ payload }: { payload: ChatMessage }) => {
      if (!active || !payload?.id) return;
      addMessage(payload);
    });
    channel.on("presence", { event: "sync" }, () => {
      if (!active) return;
      // Only ids are read from presence: its payload is client-controlled, so
      // names and avatars come from the profiles table instead.
      setOnlineIds(Object.keys((channel as any).presenceState()).filter(id => id !== user.id));
    });
    channel.subscribe(async (status: string) => {
      if (!active) return;
      if (status === "SUBSCRIBED") {
        setConnected(true);
        await channel.track({ joined_at: new Date().toISOString() });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        setConnected(false);
        setError("The reader room connection was interrupted. Check your connection and refresh.");
      }
    });

    return () => {
      active = false;
      setConnected(false);
      setOnlineIds([]);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [user?.id, addMessage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const currentMention = draft.match(/@([a-zA-Z0-9_-]*)$/);
  const suggestions = useMemo(() => {
    if (!currentMention) return [];
    const query = currentMention[1].toLowerCase();
    const readerMatches = people.filter(person => person.id !== user?.id && (person.username.toLowerCase().includes(query) || person.display_name.toLowerCase().includes(query))).slice(0, 5).map(person => ({ key: person.id, label: person.username, sub: person.display_name, kind: "reader" as const }));
    const characterMatches = characters.filter(character => handle(character).toLowerCase().includes(query) || character.slug.includes(query)).slice(0, 5).map(character => ({ key: character.id, label: handle(character), sub: character.role_label || "Story character", kind: "character" as const }));
    return [...characterMatches, ...readerMatches].slice(0, 7);
  }, [currentMention?.[1], people, characters, user?.id]);

  useEffect(() => {
    setShowMentions(Boolean(currentMention && suggestions.length));
  }, [currentMention?.[1], suggestions.length]);

  function chooseMention(label: string) {
    setDraft(current => current.replace(/@[a-zA-Z0-9_-]*$/, `@${label} `));
    setShowMentions(false);
  }

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || !user || !connected || sending) return;
    setSending(true); setError("");
    setDraft("");
    setShowMentions(false);
    setShowEmojis(false);
    const { data, error: sendError } = await db.rpc("send_reader_room_message", { p_text: text });
    if (sendError || !data) {
      setError("Your message did not send. Please try again.");
      setDraft(text);
    } else {
      addMessage(data as ChatMessage);
      const character = taggedCharacter(text, characters);
      if (character) void askCharacter(character, text);
    }
    setSending(false);
  }

  async function askCharacter(character: Character, text: string) {
    setTypingName(character.name);
    const { data, error: replyError } = await supabase.functions.invoke("yakira-room", { body: { characterId: character.id, message: text } });
    if (replyError || !data?.message) setError(await functionError(data, replyError, "") || `${character.name} could not reply just now.`);
    else addMessage(data.message as ChatMessage);
    setTypingName("");
  }

  function addEmoji(emoji: string) {
    const box = composerRef.current;
    const at = box?.selectionStart ?? draft.length, end = box?.selectionEnd ?? at;
    setDraft((draft.slice(0, at) + emoji + draft.slice(end)).slice(0, 1200));
    window.requestAnimationFrame(() => { box?.focus(); box?.setSelectionRange(at + emoji.length, at + emoji.length); });
  }

  function onComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
    if (event.key === "Escape") setShowMentions(false);
  }

  async function copyInvite() {
    const invite = window.location.origin + "/group-chat";
    try {
      if (navigator.share) await navigator.share({ title: "Yakira Springs Reader Room", text: "Join the Yakira Springs reader room.", url: invite });
      else await navigator.clipboard.writeText(invite);
      setCopied(true); setNotice("Reader room invite link copied.");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      try { await navigator.clipboard.writeText(invite); setCopied(true); setNotice("Reader room invite link copied."); }
      catch { setNotice("Copy this invite link: " + invite); }
    }
  }

  async function downloadChatImage() {
    if (!captureRef.current) return;
    setNotice(""); setError("");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#F5F8FF" });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "yakira-springs-reader-room.png";
      link.click();
      setNotice("Your reader-room image is ready.");
    } catch {
      setError("Could not create the chat image. Please try again.");
    }
  }

  const avatarFor = (message: ChatMessage) => message.role === "character" ? coverUrl(message.avatarPath) ?? "" : publicAvatar(message.avatarPath);

  const members = [
    { id: user?.id ?? "me", username: profile?.username || "you", display_name: profile?.display_name || "You", avatar_path: profile?.avatar_path || null },
    ...people.filter(person => onlineIds.includes(person.id)),
  ];

  return (
    <section className="min-h-[90vh] px-3 sm:px-5 pt-32 pb-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 px-1">
          <div><Link to="/questions" className="mb-3 inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-subtle hover:text-brand"><ArrowLeft size={12} /> Reader Q&A</Link><p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Yakira Springs · Community</p><h1 className="mt-2 font-display text-4xl md:text-5xl text-ink">The reader room.</h1></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => void copyInvite()} className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-4 py-2.5 font-tech text-[11px] uppercase tracking-widest text-ink hover:bg-brand/20"><Copy size={13} /> {copied ? "Copied" : "Invite"}</button>
            <button onClick={() => void downloadChatImage()} className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2.5 font-tech text-[11px] uppercase tracking-widest text-ink/80 hover:border-brand hover:text-ink"><Camera size={13} /> Share chat</button>
          </div>
        </div>

        <div className="grid min-h-[680px] overflow-hidden rounded-2xl border border-brand/20 bg-paper shadow-deep lg:grid-cols-[310px_minmax(0,1fr)]">
          <aside className={`${showMembers ? "block" : "hidden"} border-b border-ink/10 bg-card lg:block lg:border-b-0 lg:border-r`}>
            <div className="flex items-center justify-between border-b border-ink/10 px-5 py-5">
              <div><p className="font-display text-xl text-ink">YAKIRA SPRINGS</p><p className="mt-1 font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Reader community</p></div>
              <button onClick={() => setShowMembers(false)} className="lg:hidden text-subtle"><MoreHorizontal size={20} /></button>
            </div>
            <div className="p-4">
              <div className="rounded-xl border border-brand/20 bg-brand/[0.07] p-4">
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-brand/15 text-brand"><Users size={17} /></span><div className="min-w-0 flex-1"><p className="font-sans text-sm font-semibold text-ink">The Reader Room</p><p className="mt-0.5 text-[11px] text-subtle">One room · everyone welcome</p></div><span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-400"}`} /></div>
                <div className="mt-4 flex items-center justify-between text-[11px] text-subtle"><span className="flex items-center gap-1.5">{connected ? <Wifi size={12} className="text-emerald-400" /> : <WifiOff size={12} className="text-amber-400" />}{connected ? "Connected" : "Connecting"}</span><span>{members.length} here</span></div>
              </div>
              <div className="mt-7 flex items-center justify-between"><p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">Online now</p><span className="rounded-full bg-emerald-600/10 px-2 py-1 text-[11px] text-emerald-700">{members.length}</span></div>
              <div className="mt-3 space-y-3">
                {members.map(member => <div key={member.id} className="flex items-center gap-3">
                  <div className="relative h-9 w-9 overflow-hidden rounded-full border border-ink/10 bg-ink/5 grid place-items-center text-xs font-semibold text-ink">{publicAvatar(member.avatar_path) ? <img src={publicAvatar(member.avatar_path)} alt="" className="h-full w-full object-cover" /> : member.display_name.slice(0,1).toUpperCase()}<span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-400" /></div>
                  <div className="min-w-0"><p className="truncate text-xs text-ink">{member.display_name}{member.id === user?.id ? " (you)" : ""}</p><p className="truncate text-[11px] text-subtle">@{member.username}</p></div>
                </div>)}
                {members.length === 1 && <p className="text-[11px] leading-relaxed text-subtle">You're the first one here. Invite a reader to start the conversation.</p>}
              </div>
              <div className="mt-8 border-t border-ink/10 pt-5">
                <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">Keep the room kind</p>
                <p className="mt-3 text-[11px] leading-relaxed text-ink/55">Mark spoilers. Keep discussions respectful.</p>
                <Link to="/questions" className="mt-4 inline-flex items-center gap-2 text-[11px] text-brand hover:text-ink"><CircleHelp size={13} /> Ask a lasting question</Link>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between border-b border-ink/10 bg-secondary px-4 sm:px-6 py-4">
              <div className="flex items-center gap-3"><button onClick={() => setShowMembers(v => !v)} className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 text-ink/70 lg:hidden"><Users size={16} /></button><div><p className="font-sans text-sm font-semibold text-ink">The Reader Room</p><p className="mt-1 flex items-center gap-1.5 text-[11px] text-subtle"><span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-400"}`} />{connected ? "Live conversation" : "Connecting to room…"}</p></div></div>
              <div className="flex items-center gap-2"><Link to="/profile" className="rounded-full border border-ink/10 px-3 py-2 text-[11px] font-tech uppercase tracking-widest text-ink/70 hover:border-brand">Profile</Link><button onClick={() => void signOut()} aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 text-subtle hover:text-ink"><LogOut size={14} /></button></div>
            </div>

            <div ref={captureRef} className="flex min-h-[540px] flex-1 flex-col bg-[#F5F8FF]">
              <div className="px-4 pt-5 text-center"><span className="rounded-full border border-ink/10 bg-muted px-3 py-1.5 text-[11px] text-subtle">Messages disappear when you refresh this room</span></div>
              <div className="flex-1 space-y-4 overflow-y-auto px-3 sm:px-6 py-6">
                {messages.length === 0 && <div className="mx-auto mt-12 max-w-sm text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-brand/30 bg-brand/10 text-brand"><MessageCircle size={22} /></div><h2 className="mt-5 font-display text-3xl text-ink">Start the conversation.</h2><p className="mt-2 text-xs leading-relaxed text-subtle">Talk books, characters, theories and the chapters you cannot stop thinking about.</p><p className="mt-5 font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Try @ to mention a reader or character</p></div>}
                {messages.map(message => {
                  const mine = message.userId === user?.id;
                  return <div key={message.id} className={`flex items-end gap-2.5 ${mine ? "justify-end" : "justify-start"}`}>
                    {!mine && <div className="mb-1 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-ink/10 bg-ink/5 grid place-items-center text-[11px] text-ink">{avatarFor(message) ? <img src={avatarFor(message)} alt="" className="h-full w-full object-cover" /> : message.displayName.slice(0,1).toUpperCase()}</div>}
                    <div className={`max-w-[86%] sm:max-w-[72%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                      {!mine && <p className="mb-1 ml-1 text-[11px] text-subtle">{message.displayName} <span className="text-brand">@{message.username}</span>{message.role === "author" && <span className="ml-2 rounded bg-brand/15 px-1.5 py-0.5 font-tech text-[11px] text-brand">AUTHOR</span>}{message.role === "character" && <span className="ml-2 rounded bg-brand/15 px-1.5 py-0.5 font-tech text-[11px] text-brand">CHARACTER</span>}</p>}
                      <div className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-lg ${mine ? "rounded-br-sm border border-[#0A5CFF] bg-[#0A5CFF] text-white" : "rounded-bl-sm border border-ink/10 bg-white text-foreground/90"}`}>
                        <p className="whitespace-pre-wrap break-words">{renderMessageText(message.text)}</p>
                        <p className={`mt-1.5 text-right text-[11px] ${mine ? "text-white/75" : "text-subtle"}`}>{timeLabel(message.createdAt)}</p>
                      </div>
                    </div>
                    {mine && <div className="mb-1 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-ink/10 bg-[#E6EFFF] grid place-items-center text-[11px] text-ink">{publicAvatar(profile?.avatar_path) ? <img src={publicAvatar(profile?.avatar_path)} alt="" className="h-full w-full object-cover" /> : (profile?.display_name || "Y").slice(0,1).toUpperCase()}</div>}
                  </div>;
                })}
                {typingName && <p role="status" className="text-[11px] text-subtle">{typingName} is typing…</p>}
                <div ref={bottomRef} />
              </div>
              {showMentions && <div className="mx-3 sm:mx-6 mb-2 rounded-xl border border-brand/25 bg-secondary p-2 shadow-2xl">
                <p className="px-2 py-1 font-tech text-[11px] uppercase tracking-widest text-subtle">Mention a reader or character</p>
                {suggestions.map(item => <button key={item.key} type="button" onMouseDown={e => e.preventDefault()} onClick={() => chooseMention(item.label)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-brand/10"><span className="text-xs text-ink">@{item.label}</span><span className="text-[11px] text-subtle">{item.sub}</span></button>)}
              </div>}
              <div className="border-t border-ink/10 bg-secondary p-3 sm:p-4">
                {error && <p role="alert" className="mb-2 px-2 text-[11px] text-red-700">{error}</p>}
                {notice && <p role="status" className="mb-2 px-2 text-[11px] text-brand">{notice}</p>}
                {showEmojis && <div className="mb-2 grid grid-cols-8 gap-1 rounded-xl border border-ink/10 bg-card p-2 sm:grid-cols-16">
                  {EMOJIS.map(emoji => <button key={emoji} type="button" onClick={() => addEmoji(emoji)} className="rounded-lg py-1.5 text-xl hover:bg-secondary">{emoji}</button>)}
                </div>}
                <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-2xl border border-ink/10 bg-muted p-2 focus-within:border-brand/40">
                  <button type="button" onClick={() => setShowEmojis(v => !v)} aria-label="Emojis" aria-expanded={showEmojis} className="grid h-10 w-9 shrink-0 place-items-center text-subtle hover:text-brand"><Smile size={18} /></button>
                  <textarea ref={composerRef} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={onComposerKeyDown} onBlur={() => window.setTimeout(() => setShowMentions(false), 150)} rows={1} maxLength={1200} placeholder={connected ? "Message… @ to tag" : "Connecting to the reader room…"} disabled={!connected} className="max-h-32 min-h-10 flex-1 resize-y bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-subtle/70 disabled:opacity-50" />
                  <button type="submit" disabled={!draft.trim() || !connected || sending} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand text-white shadow-deep hover:brightness-110 disabled:opacity-30"><Send size={17} /></button>
                </form>
                <p className="mt-2 px-2 text-center text-[11px] text-subtle/70">Enter to send · Shift + Enter for a new line</p>
              </div>
              <div className="border-t border-ink/10 px-4 py-3 text-center"><p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle/60">Want a reader community like this for your stories? DM Zenthros.</p></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function GroupChatPage() {
  return <AuthWall><ReaderRoom /></AuthWall>;
}
