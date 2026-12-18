import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Camera, Check, CircleHelp, Copy, LogOut, MessageCircle, MoreHorizontal, Paperclip, Send, Smile, Users, Wifi, WifiOff } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";

const db = supabase as any;

type Person = { id: string; username: string; display_name: string; avatar_path: string | null };
type Character = { id: string; name: string; slug: string; role_label: string; avatar_path: string | null };
type ChatMessage = {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarPath: string | null;
  role: "reader" | "author";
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
    ? <span key={index} className="font-semibold text-sky-300">{part}</span>
    : <span key={index}>{part}</span>);
}

function ReaderRoom() {
  const { user, profile, role, signOut } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [online, setOnline] = useState<Person[]>([]);
  const [draft, setDraft] = useState("");
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showMentions, setShowMentions] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!user) return;
    let active = true;
    const channel = supabase.channel("yakira-reader-room", {
      config: { private: true, presence: { key: user.id } },
    });
    channelRef.current = channel;

    channel.on("broadcast", { event: "reader-message" }, ({ payload }: { payload: ChatMessage }) => {
      if (!active || !payload?.id) return;
      setMessages(current => current.some(message => message.id === payload.id) ? current : [...current, payload].slice(-160));
    });
    channel.on("presence", { event: "sync" }, () => {
      if (!active) return;
      const state = (channel as any).presenceState() as Record<string, Array<any>>;
      const seen = new Map<string, Person>();
      Object.values(state).flat().forEach((entry: any) => {
        if (entry?.user_id && entry.user_id !== user.id) {
          seen.set(entry.user_id, {
            id: entry.user_id,
            username: entry.username || "reader",
            display_name: entry.display_name || entry.username || "Reader",
            avatar_path: entry.avatar_path || null,
          });
        }
      });
      setOnline([...seen.values()]);
    });
    channel.subscribe(async (status: string) => {
      if (!active) return;
      if (status === "SUBSCRIBED") {
        setConnected(true);
        await channel.track({
          user_id: user.id,
          username: profile?.username || user.email?.split("@")[0] || "reader",
          display_name: profile?.display_name || "Reader",
          avatar_path: profile?.avatar_path || null,
          joined_at: new Date().toISOString(),
        });
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
        setConnected(false);
        setError("The reader room connection was interrupted. Check your connection and refresh.");
      }
    });

    return () => {
      active = false;
      setConnected(false);
      setOnline([]);
      channelRef.current = null;
      void supabase.removeChannel(channel);
    };
  }, [user?.id, profile?.username, profile?.display_name, profile?.avatar_path]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const currentMention = draft.match(/@([a-zA-Z0-9_-]*)$/);
  const suggestions = useMemo(() => {
    if (!currentMention) return [];
    const query = currentMention[1].toLowerCase();
    const readerMatches = people.filter(person => person.id !== user?.id && (person.username.toLowerCase().includes(query) || person.display_name.toLowerCase().includes(query))).slice(0, 5).map(person => ({ key: person.id, label: person.username, sub: person.display_name, kind: "reader" as const }));
    const characterMatches = characters.filter(character => character.name.toLowerCase().includes(query) || character.slug.includes(query.replace(/\s/g, "-"))).slice(0, 5).map(character => ({ key: character.id, label: character.name.replace(/\s+/g, "_"), sub: character.role_label || "Story character", kind: "character" as const }));
    return [...readerMatches, ...characterMatches].slice(0, 7);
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
    const channel = channelRef.current;
    if (!text || !user || !channel || !connected || sending) return;
    setSending(true); setError("");
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      userId: user.id,
      username: profile?.username || user.email?.split("@")[0] || "reader",
      displayName: profile?.display_name || "Reader",
      avatarPath: profile?.avatar_path || null,
      role,
      text,
      createdAt: new Date().toISOString(),
    };
    setMessages(current => [...current, message].slice(-160));
    setDraft("");
    setShowMentions(false);
    const status = await channel.send({ type: "broadcast", event: "reader-message", payload: message });
    if (status !== "ok") {
      setMessages(current => current.filter(item => item.id !== message.id));
      setError("Your message did not send. Please try again.");
      setDraft(text);
    }
    setSending(false);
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
      const dataUrl = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#05070b" });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = "yakira-springs-reader-room.png";
      link.click();
      setNotice("Your reader-room image is ready.");
    } catch {
      setError("Could not create the chat image. Please try again.");
    }
  }

  const members = [
    { id: user?.id ?? "me", username: profile?.username || "you", display_name: profile?.display_name || "You", avatar_path: profile?.avatar_path || null },
    ...online,
  ];

  return (
    <section className="min-h-[90vh] px-3 sm:px-5 pt-32 pb-16">
      <div className="mx-auto max-w-7xl">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 px-1">
          <div><Link to="/questions" className="mb-3 inline-flex items-center gap-2 font-tech text-[9px] uppercase tracking-widest text-steel hover:text-flame"><ArrowLeft size={12} /> Reader Q&A</Link><p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">Yakira Springs · Community</p><h1 className="mt-2 font-display text-4xl md:text-5xl tracking-wider text-ivory">The reader room.</h1></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => void copyInvite()} className="inline-flex items-center gap-2 rounded-full border border-flame/40 bg-flame/10 px-4 py-2.5 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/20"><Copy size={13} /> {copied ? "Copied" : "Invite"}</button>
            <button onClick={() => void downloadChatImage()} className="inline-flex items-center gap-2 rounded-full border border-ivory/15 px-4 py-2.5 font-tech text-[9px] uppercase tracking-widest text-ivory/80 hover:border-flame hover:text-ivory"><Camera size={13} /> Share chat</button>
          </div>
        </div>

        <div className="grid min-h-[680px] overflow-hidden rounded-2xl border border-flame/20 bg-[#090d13] shadow-[0_25px_90px_-45px_rgba(63,135,248,0.3)] lg:grid-cols-[310px_minmax(0,1fr)]">
          <aside className={`${showMembers ? "block" : "hidden"} border-b border-ivory/10 bg-[#070a0f] lg:block lg:border-b-0 lg:border-r`}>
            <div className="flex items-center justify-between border-b border-ivory/10 px-5 py-5">
              <div><p className="font-display text-xl tracking-widest text-ivory">YAKIRA SPRINGS</p><p className="mt-1 font-tech text-[8px] uppercase tracking-[0.25em] text-flame">Reader community</p></div>
              <button onClick={() => setShowMembers(false)} className="lg:hidden text-steel"><MoreHorizontal size={20} /></button>
            </div>
            <div className="p-4">
              <div className="rounded-xl border border-flame/20 bg-flame/[0.07] p-4">
                <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-flame/15 text-flame"><Users size={17} /></span><div className="min-w-0 flex-1"><p className="font-sans text-sm font-semibold text-ivory">The Reader Room</p><p className="mt-0.5 text-[10px] text-steel">One room · everyone welcome</p></div><span className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-400"}`} /></div>
                <div className="mt-4 flex items-center justify-between text-[10px] text-steel"><span className="flex items-center gap-1.5">{connected ? <Wifi size={12} className="text-emerald-400" /> : <WifiOff size={12} className="text-amber-400" />}{connected ? "Connected" : "Connecting"}</span><span>{members.length} here</span></div>
              </div>
              <div className="mt-7 flex items-center justify-between"><p className="font-tech text-[8px] uppercase tracking-[0.3em] text-steel">Online now</p><span className="rounded-full bg-emerald-400/10 px-2 py-1 text-[9px] text-emerald-300">{members.length}</span></div>
              <div className="mt-3 space-y-3">
                {members.map(member => <div key={member.id} className="flex items-center gap-3">
                  <div className="relative h-9 w-9 overflow-hidden rounded-full border border-ivory/10 bg-ivory/5 grid place-items-center text-xs font-semibold text-ivory">{publicAvatar(member.avatar_path) ? <img src={publicAvatar(member.avatar_path)} alt="" className="h-full w-full object-cover" /> : member.display_name.slice(0,1).toUpperCase()}<span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#070a0f] bg-emerald-400" /></div>
                  <div className="min-w-0"><p className="truncate text-xs text-ivory">{member.display_name}{member.id === user?.id ? " (you)" : ""}</p><p className="truncate text-[10px] text-steel">@{member.username}</p></div>
                </div>)}
                {members.length === 1 && <p className="text-[11px] leading-relaxed text-steel">You're the first one here. Invite a reader to start the conversation.</p>}
              </div>
              <div className="mt-8 border-t border-ivory/10 pt-5">
                <p className="font-tech text-[8px] uppercase tracking-[0.3em] text-steel">Keep the room kind</p>
                <p className="mt-3 text-[11px] leading-relaxed text-ivory/55">Mark spoilers, respect other readers and keep discussions welcoming. Messages are temporary and clear when you refresh or leave.</p>
                <Link to="/questions" className="mt-4 inline-flex items-center gap-2 text-[11px] text-flame hover:text-ivory"><CircleHelp size={13} /> Ask a lasting question</Link>
              </div>
            </div>
          </aside>

          <div className="flex min-w-0 flex-col">
            <div className="flex items-center justify-between border-b border-ivory/10 bg-[#0c1119] px-4 sm:px-6 py-4">
              <div className="flex items-center gap-3"><button onClick={() => setShowMembers(v => !v)} className="grid h-9 w-9 place-items-center rounded-full border border-ivory/10 text-ivory/70 lg:hidden"><Users size={16} /></button><div><p className="font-sans text-sm font-semibold text-ivory">The Reader Room</p><p className="mt-1 flex items-center gap-1.5 text-[10px] text-steel"><span className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-400" : "bg-amber-400"}`} />{connected ? "Live conversation" : "Connecting to room…"}</p></div></div>
              <div className="flex items-center gap-2"><Link to="/profile" className="rounded-full border border-ivory/10 px-3 py-2 text-[9px] font-tech uppercase tracking-widest text-ivory/70 hover:border-flame">Profile</Link><button onClick={() => void signOut()} aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-full border border-ivory/10 text-steel hover:text-ivory"><LogOut size={14} /></button></div>
            </div>

            <div ref={captureRef} className="flex min-h-[540px] flex-1 flex-col bg-[radial-gradient(ellipse_at_top,_rgba(41,82,129,0.12),_transparent_50%),linear-gradient(180deg,#0b1017,#090d13)]">
              <div className="px-4 pt-5 text-center"><span className="rounded-full border border-ivory/10 bg-black/25 px-3 py-1.5 text-[9px] text-steel">Messages disappear when you refresh this room</span></div>
              <div className="flex-1 space-y-4 overflow-y-auto px-3 sm:px-6 py-6">
                {messages.length === 0 && <div className="mx-auto mt-12 max-w-sm text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-flame/30 bg-flame/10 text-flame"><MessageCircle size={22} /></div><h2 className="mt-5 font-display text-3xl tracking-wider text-ivory">Start the conversation.</h2><p className="mt-2 text-xs leading-relaxed text-steel">Talk books, characters, theories and the chapters you cannot stop thinking about.</p><p className="mt-5 font-tech text-[8px] uppercase tracking-[0.25em] text-flame">Try @ to mention a reader or character</p></div>}
                {messages.map(message => {
                  const mine = message.userId === user?.id;
                  return <div key={message.id} className={`flex items-end gap-2.5 ${mine ? "justify-end" : "justify-start"}`}>
                    {!mine && <div className="mb-1 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-ivory/10 bg-ivory/5 grid place-items-center text-[10px] text-ivory">{publicAvatar(message.avatarPath) ? <img src={publicAvatar(message.avatarPath)} alt="" className="h-full w-full object-cover" /> : message.displayName.slice(0,1).toUpperCase()}</div>}
                    <div className={`max-w-[86%] sm:max-w-[72%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                      {!mine && <p className="mb-1 ml-1 text-[10px] text-steel">{message.displayName} <span className="text-flame">@{message.username}</span>{message.role === "author" && <span className="ml-2 rounded bg-flame/15 px-1.5 py-0.5 font-tech text-[7px] text-flame">AUTHOR</span>}</p>}
                      <div className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-lg ${mine ? "rounded-br-sm border border-sky-400/20 bg-[#143a63] text-white" : "rounded-bl-sm border border-ivory/10 bg-[#171e29] text-ivory/90"}`}>
                        <p className="whitespace-pre-wrap break-words">{renderMessageText(message.text)}</p>
                        <p className={`mt-1.5 text-right text-[9px] ${mine ? "text-sky-100/55" : "text-steel"}`}>{timeLabel(message.createdAt)}</p>
                      </div>
                    </div>
                    {mine && <div className="mb-1 h-8 w-8 shrink-0 overflow-hidden rounded-full border border-sky-300/20 bg-sky-400/15 grid place-items-center text-[10px] text-sky-100">{publicAvatar(profile?.avatar_path) ? <img src={publicAvatar(profile?.avatar_path)} alt="" className="h-full w-full object-cover" /> : (profile?.display_name || "Y").slice(0,1).toUpperCase()}</div>}
                  </div>;
                })}
                <div ref={bottomRef} />
              </div>
              {showMentions && <div className="mx-3 sm:mx-6 mb-2 rounded-xl border border-flame/25 bg-[#111a26] p-2 shadow-2xl">
                <p className="px-2 py-1 font-tech text-[8px] uppercase tracking-widest text-steel">Mention a reader or character</p>
                {suggestions.map(item => <button key={item.key} type="button" onClick={() => chooseMention(item.label)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-flame/10"><span className="text-xs text-ivory">@{item.label}</span><span className="text-[10px] text-steel">{item.sub}</span></button>)}
              </div>}
              <div className="border-t border-ivory/10 bg-[#0b1017] p-3 sm:p-4">
                {error && <p role="alert" className="mb-2 px-2 text-[11px] text-red-300">{error}</p>}
                {notice && <p role="status" className="mb-2 px-2 text-[11px] text-flame">{notice}</p>}
                <form onSubmit={sendMessage} className="flex items-end gap-2 rounded-2xl border border-ivory/10 bg-[#151c27] p-2 focus-within:border-flame/40">
                  <button type="button" aria-label="Emoji picker unavailable" title="Use your keyboard's emoji picker" className="grid h-10 w-9 shrink-0 place-items-center text-steel hover:text-ivory"><Smile size={18} /></button>
                  <textarea value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={onComposerKeyDown} onBlur={() => window.setTimeout(() => setShowMentions(false), 150)} rows={1} maxLength={1200} placeholder={connected ? "Message the room… use @ to mention" : "Connecting to the reader room…"} disabled={!connected} className="max-h-32 min-h-10 flex-1 resize-y bg-transparent py-2.5 text-sm text-ivory outline-none placeholder:text-steel/70 disabled:opacity-50" />
                  <button type="button" aria-label="Attachments are not enabled" title="Attachments are not enabled in the temporary room" className="grid h-10 w-8 shrink-0 place-items-center text-steel/60"><Paperclip size={17} /></button>
                  <button type="submit" disabled={!draft.trim() || !connected || sending} aria-label="Send message" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-flame text-white shadow-[0_0_22px_rgba(63,135,248,0.25)] hover:brightness-110 disabled:opacity-30"><Send size={17} /></button>
                </form>
                <p className="mt-2 px-2 text-center text-[9px] text-steel/70">Enter to send · Shift + Enter for a new line · temporary room, no message archive</p>
              </div>
              <div className="border-t border-ivory/10 px-4 py-3 text-center"><p className="font-tech text-[8px] uppercase tracking-[0.18em] text-steel/60">Want a reader community like this for your stories? DM Ascendify.</p></div>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-[10px] text-steel/60">Only people currently connected can see messages. Refreshing or leaving clears your local chat view.</p>
      </div>
    </section>
  );
}

export function GroupChatPage() {
  return <AuthWall><ReaderRoom /></AuthWall>;
}
