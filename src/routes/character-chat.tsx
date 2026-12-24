import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, Camera, Send, ShieldCheck } from "lucide-react";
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
  const captureRef = useRef<HTMLDivElement>(null);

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

  async function downloadChatImage() {
    if (!meta || !captureRef.current) return;
    setError("");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(captureRef.current, { cacheBust: true, pixelRatio: 2, backgroundColor: "#F5F8FF" });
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
              <div><h1 className="font-display text-3xl sm:text-4xl text-ink">{meta?.name || "Character chat"}</h1><p className="mt-1 text-xs text-subtle">{meta?.role_label}</p>{meta?.book && <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/55"><BookOpen size={13} /> {meta.book.title}</p>}</div>
              {started && <div className="flex flex-wrap gap-2">
                <button onClick={() => void downloadChatImage()} disabled={sending} className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 font-tech text-[11px] uppercase tracking-widest text-ink/70 disabled:opacity-40"><Camera size={13} /> Share chat</button>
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
              {messages.map(item => <div key={item.id} className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 ${item.role === "user" ? "rounded-br-sm border border-brand bg-brand text-white" : "rounded-bl-sm border border-ink/10 bg-card text-foreground/90"}`}>
                  {item.role === "assistant" && <p className="mb-2 font-tech text-[11px] uppercase tracking-widest text-brand">{meta.name}</p>}
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed">{item.content}</p>
                </div>
              </div>)}
              {sending && <p className="text-xs text-subtle">{meta.name} is typing…</p>}
              <div ref={bottomRef} />
            </div>
            <div className="border-t border-ink/10 bg-secondary p-3 sm:p-4">
              {error && <p role="alert" className="mb-2 text-[11px] text-red-700">{error}</p>}
              <form onSubmit={send} className="flex items-end gap-2 rounded-2xl border border-ink/10 bg-muted p-2 focus-within:border-brand/40">
                <textarea value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={keyDown} rows={1} maxLength={2000} placeholder={`Message ${meta.name}…`} className="max-h-32 min-h-11 flex-1 resize-y bg-transparent px-2 py-3 text-sm text-ink outline-none placeholder:text-subtle/70" />
                <button type="submit" disabled={!draft.trim() || sending} aria-label="Send message" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-white disabled:opacity-30"><Send size={17} /></button>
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
