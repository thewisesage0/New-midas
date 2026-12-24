import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Camera, Reply, Send, ShieldCheck, Smile, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";
import { functionError } from "@/lib/function-error";
import { coverUrl } from "@/lib/books";

type ChatLine = { id: string; role: "user" | "assistant"; content: string; createdAt: string; replyTo?: Quote; reaction?: string };
type Quote = { id: string; name: string; text: string };
type CharacterMeta = {
  id: string; name: string; slug: string; role_label: string; greeting: string;
  book: { id: string; title: string }; chapterCount: number; hasEpilogue?: boolean; spoilerSafe: boolean; aiConfigured: boolean; isAuthor: boolean;
};

const EMOJIS = ["😀","😂","🥹","😊","😍","🥰","😘","😉","😏","🤭","😳","🙈","😢","😭","😤","😡","😱","🤔","🙄","😴","❤️","💔","🔥","✨","👀","👍","👎","🙏","👏","💀","🎉","🌹"];
// A short pause after the last message, so several can be answered together.
const WAIT_AFTER_SEND = 2200;
const WAIT_WHILE_TYPING = 1800;
const pause = (ms: number) => new Promise(resolve => window.setTimeout(resolve, ms));
const line = (role: ChatLine["role"], content: string, replyTo?: Quote): ChatLine =>
  ({ id: crypto.randomUUID(), role, content, createdAt: new Date().toISOString(), replyTo });

function CharacterChat() {
  const { role } = useAuth();
  const isAuthor = role === "author";
  const slug = new URLSearchParams(window.location.search).get("character") || "";
  const [meta, setMeta] = useState<CharacterMeta | null>(null);
  const [portrait, setPortrait] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    (supabase as any).from("ai_characters").select("avatar_path").eq("slug", slug).maybeSingle()
      .then(({ data }: { data: { avatar_path: string | null } | null }) => { if (alive) setPortrait(coverUrl(data?.avatar_path)); });
    return () => { alive = false; };
  }, [slug]);
  const [loading, setLoading] = useState(true);
  const [chapter, setChapter] = useState("1");
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<ChatLine[]>([]);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Quote | null>(null);
  const [showEmojis, setShowEmojis] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const captureRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesRef = useRef<ChatLine[]>([]);
  const queueRef = useRef<string[]>([]);
  const timerRef = useRef<number>(undefined);
  const busyRef = useRef(false);
  // Raised on "New chat" and on leaving, so late replies are dropped.
  const sessionRef = useRef(0);

  function update(change: (current: ChatLine[]) => ChatLine[]) {
    messagesRef.current = change(messagesRef.current);
    setMessages(messagesRef.current);
  }
  const greet = (info: CharacterMeta) => update(() => [line("assistant", info.greeting || "I'm here. What would you like to talk about?")]);
  useEffect(() => () => { sessionRef.current += 1; window.clearTimeout(timerRef.current); }, []);

  useEffect(() => {
    let alive = true;
    async function load() {
      const { data, error: invokeError } = await supabase.functions.invoke("yakira-ai", {
        body: { action: "metadata", characterSlug: slug },
      });
      if (!alive) return;
      const failure = await functionError(data, invokeError, "Could not load this character.");
      if (!alive) return;
      if (failure) setError(failure);
      else {
        const info = data as CharacterMeta;
        setMeta(info);
        if (info.isAuthor) {
          setChapter(String(Math.max(1, info.chapterCount || 1)));
          setStarted(true);
          greet(info);
        }
      }
      setLoading(false);
    }
    if (slug) void load();
    else { setError("Choose a character from the archive first."); setLoading(false); }
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => { if (messages.length > 1) bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages.length, typing]);

  function startReaderChat(event: FormEvent) {
    event.preventDefault();
    if (!meta) return;
    const current = Number(chapter);
    if (!Number.isInteger(current) || current < 1 || current > meta.chapterCount) {
      setError(`Enter a chapter from 1 to ${meta.chapterCount}.`);
      return;
    }
    setError("");
    greet(meta);
    setStarted(true);
  }

  function schedule(delay: number) {
    window.clearTimeout(timerRef.current);
    setWaiting(true);
    timerRef.current = window.setTimeout(() => void flush(), delay);
  }

  async function flush() {
    window.clearTimeout(timerRef.current);
    setWaiting(false);
    if (!meta || busyRef.current || !queueRef.current.length) return;
    const session = sessionRef.current;
    // Up to five messages (4,000 characters) go together.
    const ids: string[] = [];
    let size = 0;
    for (const id of queueRef.current) {
      size += messagesRef.current.find(item => item.id === id)?.content.length ?? 0;
      if (ids.length === 5 || (ids.length && size > 4000)) break;
      ids.push(id);
    }
    const batch = ids.map(id => messagesRef.current.find(item => item.id === id)!);
    const unanswered = new Set(queueRef.current);
    const history = messagesRef.current.filter(item => !unanswered.has(item.id)).slice(-16)
      .map(item => ({ role: item.role, content: item.content, replyTo: item.replyTo?.text }));
    queueRef.current = queueRef.current.slice(ids.length);
    busyRef.current = true;
    setTyping(true); setError(""); setFailed(false);

    const { data, error: invokeError } = await supabase.functions.invoke("yakira-ai", {
      body: { action: "chat", characterId: meta.id, chapterNumber: isAuthor ? null : Number(chapter), history, messages: batch.map(item => ({ text: item.content, replyTo: item.replyTo?.text })) },
    });
    const failure = await functionError(data, invokeError, "The character could not reply. Try again.");
    if (session !== sessionRef.current) return;
    if (failure) {
      queueRef.current = [...ids, ...queueRef.current];
      busyRef.current = false;
      setTyping(false); setError(failure); setFailed(true);
      return;
    }

    const reaction = data.reaction as { to: number; emoji: string } | null;
    const target = reaction ? ids[reaction.to - 1] : undefined;
    if (target) update(current => current.map(item => item.id === target ? { ...item, reaction: reaction!.emoji } : item));
    const bubbles = (data.messages ?? [{ text: data.reply, replyTo: null }]) as { text: string; replyTo: number | null }[];
    for (const [index, bubble] of bubbles.entries()) {
      setTyping(true);
      // Later bubbles take a moment to "type"; the first has already waited on the server.
      await pause(index ? Math.min(2600, 700 + bubble.text.length * 18) : 400);
      if (session !== sessionRef.current) return;
      const quoted = bubble.replyTo ? batch[bubble.replyTo - 1] : undefined;
      setTyping(false);
      update(current => [...current, line("assistant", bubble.text, quoted && { id: quoted.id, name: "You", text: quoted.content.slice(0, 120) })]);
    }
    busyRef.current = false;
    if (queueRef.current.length) schedule(WAIT_AFTER_SEND);
  }

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!meta || !text || !started) return;
    const mine = line("user", text, replyingTo ?? undefined);
    update(current => [...current, mine]);
    queueRef.current.push(mine.id);
    setDraft(""); setReplyingTo(null); setShowEmojis(false); setError(""); setFailed(false);
    if (!busyRef.current) schedule(WAIT_AFTER_SEND);
    inputRef.current?.focus();
  }

  function type(value: string) {
    setDraft(value);
    if (waiting && !busyRef.current) schedule(WAIT_WHILE_TYPING);
  }

  function addEmoji(emoji: string) {
    const box = inputRef.current;
    const at = box?.selectionStart ?? draft.length;
    const end = box?.selectionEnd ?? at;
    type((draft.slice(0, at) + emoji + draft.slice(end)).slice(0, 2000));
    window.requestAnimationFrame(() => { box?.focus(); box?.setSelectionRange(at + emoji.length, at + emoji.length); });
  }

  function replyTo(item: ChatLine) {
    setReplyingTo({ id: item.id, name: item.role === "user" ? "You" : meta?.name || "Character", text: item.content.slice(0, 120) });
    inputRef.current?.focus();
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); }
  }

  function newChat() {
    sessionRef.current += 1;
    window.clearTimeout(timerRef.current);
    queueRef.current = [];
    busyRef.current = false;
    setTyping(false); setWaiting(false); setFailed(false); setReplyingTo(null); setShowEmojis(false);
    update(() => []);
    setDraft("");
    setError("");
    setStarted(isAuthor);
    if (meta && isAuthor) greet(meta);
  }

  async function downloadChatImage() {
    if (!meta || !captureRef.current) return;
    setError("");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#F5F8FF", filter: node => !(node instanceof HTMLElement && node.dataset.noShare) });
      const link = document.createElement("a");
      link.href = dataUrl;
      link.download = `yakira-springs-chat-${meta.slug}.png`;
      link.click();
    } catch {
      setError("Could not create the chat image. Please try again.");
    }
  }

  return (
    <section className="min-h-[88vh] px-3 sm:px-5 pt-32 pb-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/characters" className="inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-subtle hover:text-brand"><ArrowLeft size={13} /> Character archive</Link>
        <div className="mt-5 overflow-hidden rounded-2xl border border-brand/20 bg-paper">
          <header className="border-b border-ink/10 bg-secondary p-5 sm:p-7">
            <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Yakira Springs · Character AI</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4">
                {portrait && <img src={portrait} alt="" className="h-14 w-14 shrink-0 rounded-full border border-brand/20 object-cover object-[50%_20%] sm:h-16 sm:w-16" />}
                <div><h1 className="font-display text-3xl sm:text-4xl text-ink">{meta?.name || "Character chat"}</h1><p className="mt-1 text-xs text-subtle">{typing ? <span className="text-emerald-700">typing…</span> : meta?.role_label}</p>{meta?.book && <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/55"><BookOpen size={13} /> {meta.book.title}</p>}</div>
              </div>
              {started && <div className="flex flex-wrap gap-2">
                <button onClick={() => void downloadChatImage()} disabled={typing || waiting} className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 font-tech text-[11px] uppercase tracking-widest text-ink/70 disabled:opacity-40"><Camera size={13} /> Share chat</button>
                <button onClick={newChat} className="rounded-full border border-ink/15 px-4 py-2 font-tech text-[11px] uppercase tracking-widest text-ink/70">New chat</button>
              </div>}
            </div>
          </header>

          {loading && <div className="grid min-h-[55vh] place-items-center font-tech text-[11px] uppercase tracking-widest text-brand">Preparing character…</div>}
          {!loading && error && !meta && <p className="p-8 text-center text-sm text-red-700">{error}</p>}
          {!loading && meta && !meta.aiConfigured && <div className="mx-auto max-w-lg px-6 py-20 text-center"><h2 className="font-display text-3xl text-ink">The AI is being connected.</h2><p className="mt-3 text-sm text-subtle">The author is still setting up character chat.</p></div>}
          {!loading && meta?.aiConfigured && (!meta.spoilerSafe || meta.chapterCount < 1) && !isAuthor && <div className="mx-auto max-w-lg px-6 py-20 text-center"><h2 className="font-display text-3xl text-ink">Reader spoiler protection is not ready.</h2><p className="mt-3 text-sm text-subtle">Reader chat needs a manuscript with clear chapter headings.</p></div>}

          {!loading && meta?.aiConfigured && meta.spoilerSafe && meta.chapterCount > 0 && !started && !isAuthor && <div className="mx-auto max-w-lg px-6 py-16">
            <div className="text-center"><BookOpen size={26} className="mx-auto text-brand" /><p className="mt-5 font-tech text-[11px] uppercase tracking-widest text-brand">Before you begin</p><h2 className="mt-2 font-display text-3xl text-ink">Where are you in the story?</h2><p className="mt-3 text-sm text-subtle">Choose the last chapter you've finished; replies stay within that point in the story.</p></div>
            <form onSubmit={startReaderChat} className="mt-8 rounded-2xl border border-brand/20 bg-card p-5">
              <label className="block font-tech text-[11px] uppercase tracking-widest text-subtle">Latest chapter completed</label>
              <input type="number" min={1} max={meta.chapterCount} required value={chapter} onChange={e => setChapter(e.target.value)} className="mt-3 w-full rounded-xl border border-ink/10 bg-muted px-4 py-4 text-lg text-ink outline-none focus:border-brand/50" />
              <p className="mt-2 text-[11px] text-subtle">{meta.chapterCount} indexed chapters / sections{meta.hasEpilogue ? ` · choose ${meta.chapterCount} only if you have read the epilogue` : ""}</p>
              {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}
              <button className="mt-5 w-full rounded-full border border-brand bg-brand px-6 py-3.5 font-tech text-[11px] uppercase tracking-widest text-white">Enter conversation →</button>
            </form>
          </div>}

          {!loading && meta?.aiConfigured && (meta.chapterCount > 0 || isAuthor) && started && <div className="flex min-h-[58vh] flex-col">
            <div className="border-b border-ink/10 px-4 py-3 text-center"><span className="inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-emerald-700"><ShieldCheck size={12} /> {isAuthor ? "Author mode · Full story access" : `Spoiler guard · Up to chapter ${chapter}`}</span></div>
            <div ref={captureRef} className="flex-1 space-y-4 bg-[#F5F8FF] px-3 sm:px-6 py-6">
              <p className="text-center text-[11px] text-subtle">{meta.name} · {meta.book.title} · Yakira Springs<br />{isAuthor ? "May contain spoilers" : `May contain spoilers up to chapter ${chapter}`}</p>
              {messages.map(item => {
                const mine = item.role === "user";
                return <div key={item.id} className={`flex items-center gap-1.5 ${mine ? "flex-row-reverse" : ""} ${item.reaction ? "pb-3" : ""}`}>
                  <div className={`relative max-w-[82%] sm:max-w-[74%] rounded-2xl px-4 py-3 ${mine ? "rounded-br-sm border border-brand bg-brand text-white" : "rounded-bl-sm border border-ink/10 bg-card text-foreground/90"}`}>
                    {!mine && <p className="mb-2 font-tech text-[11px] uppercase tracking-widest text-brand">{meta.name}</p>}
                    {item.replyTo && <div className={`mb-2 rounded-lg border-l-2 px-2.5 py-1.5 text-[11px] leading-snug ${mine ? "border-white/80 bg-white/15" : "border-brand bg-secondary"}`}><p className="font-semibold">{item.replyTo.name}</p><p className="line-clamp-2 break-words opacity-80">{item.replyTo.text}</p></div>}
                    <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{item.content}</p>
                    {item.reaction && <span aria-label={`${meta.name} reacted ${item.reaction}`} className="absolute -bottom-3 left-3 rounded-full border border-ink/10 bg-card px-1.5 py-0.5 text-sm leading-none shadow-sm">{item.reaction}</span>}
                  </div>
                  <button type="button" data-no-share="true" onClick={() => replyTo(item)} aria-label={`Reply to: ${item.content.slice(0, 40)}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-subtle/60 hover:bg-secondary hover:text-brand"><Reply size={14} /></button>
                </div>;
              })}
              {typing && <div data-no-share="true" role="status" aria-label={`${meta.name} is typing`} className="flex"><span className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-ink/10 bg-card px-4 py-4">{[0, 150, 300].map(delay => <span key={delay} style={{ animationDelay: `${delay}ms` }} className="h-2 w-2 rounded-full bg-subtle/70 motion-safe:animate-bounce" />)}</span></div>}
              <div ref={bottomRef} data-no-share="true" />
            </div>
            <div className="border-t border-ink/10 bg-secondary p-3 sm:p-4">
              {error && <p role="alert" className="mb-2 text-[11px] text-red-700">{error}{failed && <button type="button" onClick={() => void flush()} className="ml-2 font-semibold underline">Try again</button>}</p>}
              {replyingTo && <div className="mb-2 flex items-start gap-2 rounded-xl border-l-2 border-brand bg-card px-3 py-2 text-[11px] text-ink"><div className="min-w-0 flex-1"><p className="font-semibold text-brand">Replying to {replyingTo.name}</p><p className="truncate text-subtle">{replyingTo.text}</p></div><button type="button" onClick={() => setReplyingTo(null)} aria-label="Cancel reply" className="text-subtle hover:text-ink"><X size={14} /></button></div>}
              {showEmojis && <div className="mb-2 grid grid-cols-8 gap-1 rounded-xl border border-ink/10 bg-card p-2 sm:grid-cols-16">
                {EMOJIS.map(emoji => <button key={emoji} type="button" onClick={() => addEmoji(emoji)} className="rounded-lg py-1.5 text-xl hover:bg-secondary">{emoji}</button>)}
              </div>}
              <form onSubmit={send} className="flex items-end gap-2 rounded-2xl border border-ink/10 bg-muted p-2 focus-within:border-brand/40">
                <button type="button" onClick={() => setShowEmojis(v => !v)} aria-label="Emojis" aria-expanded={showEmojis} className="grid h-11 w-9 shrink-0 place-items-center text-subtle hover:text-brand"><Smile size={19} /></button>
                <textarea ref={inputRef} value={draft} onChange={e => type(e.target.value)} onKeyDown={keyDown} rows={1} maxLength={2000} placeholder={`Message ${meta.name}…`} className="max-h-32 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-2 py-3 text-sm text-ink outline-none placeholder:text-subtle/70" />
                <button type="submit" disabled={!draft.trim()} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-white disabled:opacity-30"><Send size={17} /></button>
              </form>
              <p className="mt-2 text-center text-[11px] text-subtle/70">Enter to send · Shift + Enter for a new line · Chats clear when you leave.</p>
            </div>
          </div>}
        </div>
      </div>
    </section>
  );
}

export function CharacterChatPage() {
  return <AuthWall><CharacterChat /></AuthWall>;
}
