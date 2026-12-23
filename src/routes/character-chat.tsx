import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Send, ShieldCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";
import { functionError } from "@/lib/function-error";

type ChatLine = { id: string; role: "user" | "assistant"; content: string; createdAt: string };
type CharacterMeta = {
  id: string; name: string; slug: string; role_label: string; greeting: string;
  book: { id: string; title: string }; chapterCount: number; hasEpilogue?: boolean; spoilerSafe: boolean; aiConfigured: boolean; isAuthor: boolean;
};

function CharacterChat() {
  const { role } = useAuth();
  const isAuthor = role === "author";
  const slug = new URLSearchParams(window.location.search).get("character") || "";
  const [meta, setMeta] = useState<CharacterMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [chapter, setChapter] = useState("1");
  const [started, setStarted] = useState(false);
  const [messages, setMessages] = useState<ChatLine[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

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
          setMessages([{ id: "greeting", role: "assistant", content: info.greeting || "I'm here. What would you like to talk about?", createdAt: new Date().toISOString() }]);
        }
      }
      setLoading(false);
    }
    if (slug) void load();
    else { setError("Choose a character from the archive first."); setLoading(false); }
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length]);

  function startReaderChat(event: FormEvent) {
    event.preventDefault();
    if (!meta) return;
    const current = Number(chapter);
    if (!Number.isInteger(current) || current < 1 || current > meta.chapterCount) {
      setError(`Enter a chapter from 1 to ${meta.chapterCount}.`);
      return;
    }
    setError("");
    setMessages([{ id: "greeting", role: "assistant", content: meta.greeting || "I'm here. What would you like to talk about?", createdAt: new Date().toISOString() }]);
    setStarted(true);
  }

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!meta || !text || sending || !started) return;
    const previous = messages.map(item => ({ role: item.role, content: item.content })).slice(-10);
    setMessages(current => [...current, { id: crypto.randomUUID(), role: "user", content: text, createdAt: new Date().toISOString() }]);
    setDraft("");
    setSending(true);
    setError("");
    const { data, error: invokeError } = await supabase.functions.invoke("yakira-ai", {
      body: { action: "chat", characterId: meta.id, chapterNumber: isAuthor ? null : Number(chapter), message: text, history: previous },
    });
    const failure = await functionError(data, invokeError, "The character could not reply. Try again.");
    if (failure) setError(failure);
    else setMessages(current => [...current, { id: crypto.randomUUID(), role: "assistant", content: String(data.reply || ""), createdAt: new Date().toISOString() }]);
    setSending(false);
  }

  function keyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); void send(); }
  }

  function newChat() {
    setMessages([]);
    setDraft("");
    setError("");
    setStarted(isAuthor);
    if (meta && isAuthor) setMessages([{ id: "greeting", role: "assistant", content: meta.greeting || "I'm here. What would you like to talk about?", createdAt: new Date().toISOString() }]);
  }

  return (
    <section className="min-h-[88vh] px-3 sm:px-5 pt-32 pb-16">
      <div className="mx-auto max-w-5xl">
        <Link to="/characters" className="inline-flex items-center gap-2 font-tech text-[9px] uppercase tracking-widest text-steel hover:text-flame"><ArrowLeft size={13} /> Character archive</Link>
        <div className="mt-5 overflow-hidden rounded-2xl border border-flame/20 bg-obsidian">
          <header className="border-b border-ivory/10 bg-secondary p-5 sm:p-7">
            <p className="font-tech text-[8px] uppercase tracking-[0.3em] text-flame">Yakira Springs · Character AI</p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <div><h1 className="font-display text-3xl sm:text-4xl text-ivory">{meta?.name || "Character chat"}</h1><p className="mt-1 text-xs text-steel">{meta?.role_label}</p>{meta?.book && <p className="mt-3 flex items-center gap-2 text-[11px] text-ivory/55"><BookOpen size={13} /> {meta.book.title}</p>}</div>
              {started && <button onClick={newChat} className="rounded-full border border-ivory/15 px-4 py-2 font-tech text-[8px] uppercase tracking-widest text-ivory/70">New chat</button>}
            </div>
          </header>

          {loading && <div className="grid min-h-[55vh] place-items-center font-tech text-[9px] uppercase tracking-widest text-flame">Preparing character…</div>}
          {!loading && error && !meta && <p className="p-8 text-center text-sm text-red-300">{error}</p>}
          {!loading && meta && !meta.aiConfigured && <div className="mx-auto max-w-lg px-6 py-20 text-center"><h2 className="font-display text-3xl text-ivory">The AI is being connected.</h2><p className="mt-3 text-sm text-steel">The author is still setting up character chat.</p></div>}
          {!loading && meta?.aiConfigured && (!meta.spoilerSafe || meta.chapterCount < 1) && !isAuthor && <div className="mx-auto max-w-lg px-6 py-20 text-center"><h2 className="font-display text-3xl text-ivory">Reader spoiler protection is not ready.</h2><p className="mt-3 text-sm text-steel">Reader chat needs a manuscript with clear chapter headings.</p></div>}

          {!loading && meta?.aiConfigured && meta.spoilerSafe && meta.chapterCount > 0 && !started && !isAuthor && <div className="mx-auto max-w-lg px-6 py-16">
            <div className="text-center"><BookOpen size={26} className="mx-auto text-flame" /><p className="mt-5 font-tech text-[9px] uppercase tracking-widest text-flame">Before you begin</p><h2 className="mt-2 font-display text-3xl text-ivory">Where are you in the story?</h2><p className="mt-3 text-sm text-steel">Choose the last chapter you've finished; replies stay within that point in the story.</p></div>
            <form onSubmit={startReaderChat} className="mt-8 rounded-2xl border border-flame/20 bg-card p-5">
              <label className="block font-tech text-[9px] uppercase tracking-widest text-steel">Latest chapter completed</label>
              <input type="number" min={1} max={meta.chapterCount} required value={chapter} onChange={e => setChapter(e.target.value)} className="mt-3 w-full rounded-xl border border-ivory/10 bg-muted px-4 py-4 text-lg text-ivory outline-none focus:border-flame/50" />
              <p className="mt-2 text-[10px] text-steel">{meta.chapterCount} indexed chapters / sections{meta.hasEpilogue ? ` · choose ${meta.chapterCount} only if you have read the epilogue` : ""}</p>
              {error && <p role="alert" className="mt-3 text-xs text-red-300">{error}</p>}
              <button className="mt-5 w-full rounded-full border border-flame bg-flame/15 px-6 py-3.5 font-tech text-[9px] uppercase tracking-widest text-ivory">Enter conversation →</button>
            </form>
          </div>}

          {!loading && meta?.aiConfigured && (meta.chapterCount > 0 || isAuthor) && started && <div className="flex min-h-[58vh] flex-col">
            <div className="border-b border-ivory/10 px-4 py-3 text-center"><span className="inline-flex items-center gap-2 font-tech text-[8px] uppercase tracking-widest text-emerald-300"><ShieldCheck size={12} /> {isAuthor ? "Author mode · Full story access" : `Spoiler guard · Up to chapter ${chapter}`}</span></div>
            <div className="flex-1 space-y-4 px-3 sm:px-6 py-6">
              {messages.map(item => <div key={item.id} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 ${item.role === "user" ? "rounded-br-sm border border-sky-400/20 bg-[#143a63] text-white" : "rounded-bl-sm border border-ivory/10 bg-card text-foreground/90"}`}>
                  {item.role === "assistant" && <p className="mb-2 font-tech text-[8px] uppercase tracking-widest text-flame">{meta.name}</p>}
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{item.content}</p>
                </div>
              </div>)}
              {sending && <p className="text-xs text-steel">{meta.name} is typing…</p>}
              <div ref={bottomRef} />
            </div>
            <div className="border-t border-ivory/10 bg-secondary p-3 sm:p-4">
              {error && <p role="alert" className="mb-2 text-[11px] text-red-300">{error}</p>}
              <form onSubmit={send} className="flex items-end gap-2 rounded-2xl border border-ivory/10 bg-muted p-2 focus-within:border-flame/40">
                <textarea value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={keyDown} rows={1} maxLength={2000} placeholder={`Message ${meta.name}…`} className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-2 py-3 text-sm text-ivory outline-none placeholder:text-steel/70" />
                <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-flame text-white disabled:opacity-30"><Send size={17} /></button>
              </form>
              <p className="mt-2 text-center text-[9px] text-steel/70">Enter to send · Shift + Enter for a new line · Chats clear when you leave.</p>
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
