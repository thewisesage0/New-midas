import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { BadgeCheck, BookOpen, Eye, EyeOff, FileText, KeyRound, LockKeyhole, Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { extractManuscriptText, hasChapterHeadings, splitIntoChapters } from "@/lib/ai-book-ingest";

const db = supabase as any;
type BookOption = { id: string; title: string };

export function AuthorAISettings() {
  const { user } = useAuth();
  const [configured, setConfigured] = useState(false);
  const [checking, setChecking] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [books, setBooks] = useState<BookOption[]>([]);
  const [bookId, setBookId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [sourceInfo, setSourceInfo] = useState<{ file_name: string; chapter_count: number; indexed_at: string; spoiler_safe: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function refreshStatus() {
    setChecking(true);
    const { data, error: invokeError } = await supabase.functions.invoke("yakira-ai", { body: { action: "status" } });
    if (invokeError || data?.error) {
      setConfigured(false);
      setError(data?.error || "Could not check the AI connection.");
    } else {
      setConfigured(Boolean(data.configured));
    }
    setChecking(false);
  }

  useEffect(() => {
    void refreshStatus();
    db.from("books").select("id,title").order("title").then(({ data }: { data: BookOption[] | null }) => {
      setBooks(data ?? []);
      if (data?.length) setBookId(current => current || data[0].id);
    });
  }, []);

  useEffect(() => {
    if (!bookId) { setSourceInfo(null); return; }
    let alive = true;
    db.from("book_ai_sources").select("file_name,chapter_count,indexed_at,spoiler_safe").eq("book_id", bookId).maybeSingle()
      .then(({ data }: { data: { file_name: string; chapter_count: number; indexed_at: string; spoiler_safe: boolean } | null }) => {
        if (alive) setSourceInfo(data);
      });
    return () => { alive = false; };
  }, [bookId]);

  async function saveKey(event: FormEvent) {
    event.preventDefault();
    if (!apiKey.trim()) { setError("Paste your OpenAI API key first."); return; }
    setBusy(true); setError(""); setNotice("");
    const { data, error: invokeError } = await supabase.functions.invoke("yakira-ai", {
      body: { action: "configure", apiKey: apiKey.trim() },
    });
    if (invokeError || data?.error) {
      setError(data?.error || "The API key could not be saved.");
    } else {
      setConfigured(true);
      setApiKey("");
      setNotice("AI connection saved securely. The key is stored in Supabase Vault, not in the website.");
    }
    setBusy(false);
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target.files?.[0] ?? null;
    setError(""); setNotice("");
    if (!picked) return;
    if (picked.size > 20 * 1024 * 1024) {
      setError("The book file must be 20 MB or smaller.");
      event.target.value = "";
      return;
    }
    setFile(picked);
    event.target.value = "";
  }

  async function indexBook(event: FormEvent) {
    event.preventDefault();
    if (!user || !bookId || !file) {
      setError("Choose a book and its manuscript file first.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    let newPath = "";
    try {
      const extracted = await extractManuscriptText(file);
      const safeHeadings = hasChapterHeadings(extracted);
      const chapters = splitIntoChapters(extracted);
      const chapterNumbers = chapters.map(item => item.chapter_number).filter(value => value > 0 && value < 999999);
      const safeChapterCount = safeHeadings && chapterNumbers.length ? Math.max(...chapterNumbers) : 0;
      const extension = file.name.split(".").pop()?.toLowerCase() || "txt";
      const mimeType = file.type || (
        extension === "pdf" ? "application/pdf" :
        extension === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" :
        extension === "epub" ? "application/epub+zip" :
        extension === "md" ? "text/markdown" : "text/plain"
      );
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
      newPath = `${user.id}/ai-library/${bookId}/${Date.now()}-${safeName}`;

      const { data: oldSource } = await db.from("book_ai_sources").select("storage_path").eq("book_id", bookId).maybeSingle();
      const { error: uploadError } = await db.storage.from("book-manuscripts").upload(newPath, file, {
        upsert: false,
        contentType: mimeType,
      });
      if (uploadError) throw uploadError;

      const { error: clearError } = await db.from("ai_book_chapters").delete().eq("book_id", bookId);
      if (clearError) throw clearError;

      for (let offset = 0; offset < chapters.length; offset += 25) {
        const batch = chapters.slice(offset, offset + 25).map(chapter => ({
          book_id: bookId,
          chapter_number: chapter.chapter_number,
          part_number: chapter.part_number,
          chapter_title: chapter.chapter_title,
          content: chapter.content,
        }));
        const { error: insertError } = await db.from("ai_book_chapters").insert(batch);
        if (insertError) throw insertError;
      }

      const { error: sourceError } = await db.from("book_ai_sources").upsert({
        book_id: bookId,
        storage_path: newPath,
        file_name: file.name,
        mime_type: mimeType,
        chapter_count: safeChapterCount,
        spoiler_safe: safeChapterCount > 0,
        indexed_at: new Date().toISOString(),
        uploaded_by: user.id,
      });
      if (sourceError) throw sourceError;

      if (oldSource?.storage_path) {
        await db.storage.from("book-manuscripts").remove([oldSource.storage_path]);
      }
      setSourceInfo({
        file_name: file.name,
        chapter_count: safeChapterCount,
        indexed_at: new Date().toISOString(),
        spoiler_safe: safeChapterCount > 0,
      });
      setNotice(safeChapterCount > 0
        ? `Manuscript indexed: ${chapters.length} text sections across ${safeChapterCount} chapters. Reader chats will only receive chapters up to the reader's selected progress.`
        : "Manuscript text was saved for author mode, but no chapter headings were detected. Reader chat stays locked until a chapter-structured manuscript is uploaded.");
      setFile(null);
    } catch (caught) {
      if (newPath) await db.storage.from("book-manuscripts").remove([newPath]);
      setError(caught instanceof Error ? caught.message : "The manuscript could not be indexed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 grid gap-6 xl:grid-cols-2">
      <section className="glass-dark rounded-2xl border border-flame/20 p-6 md:p-8">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full border border-flame/30 bg-flame/10 text-flame"><KeyRound size={18} /></span><div><p className="font-tech text-[9px] uppercase tracking-widest text-flame">AI provider</p><h2 className="font-display text-2xl text-ivory">Connect the character engine.</h2></div></div>
        <div className="mt-6 flex items-center gap-2 text-xs">
          {configured ? <><BadgeCheck size={15} className="text-emerald-400" /><span className="text-emerald-300">API key connected</span></> : <><LockKeyhole size={15} className="text-amber-300" /><span className="text-amber-200">{checking ? "Checking connection…" : "Waiting for API key"}</span></>}
        </div>
        <form onSubmit={saveKey} className="mt-6 space-y-4">
          <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">OpenAI API key</span><span className="flex items-center gap-2 rounded-xl border border-ivory/10 bg-black/30 px-3"><input required value={apiKey} onChange={e => setApiKey(e.target.value)} type={showKey ? "text" : "password"} autoComplete="off" placeholder={configured ? "Paste a replacement key to rotate it" : "sk-…"} className="min-w-0 flex-1 bg-transparent py-3.5 text-sm text-ivory outline-none placeholder:text-steel/60" /><button type="button" onClick={() => setShowKey(v => !v)} aria-label={showKey ? "Hide key" : "Show key"} className="p-2 text-steel hover:text-ivory">{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></label>
          <button disabled={busy || checking || !apiKey.trim()} className="rounded-full border border-flame bg-flame/15 px-6 py-3.5 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/25 disabled:opacity-40">{busy ? "Saving…" : configured ? "Replace API key" : "Connect AI →"}</button>
        </form>
        <div className="mt-6 rounded-xl border border-ivory/10 bg-black/15 p-4">
          <p className="font-tech text-[9px] uppercase tracking-widest text-steel">Runtime model</p>
          <p className="mt-2 text-sm text-ivory">GPT-6 Luna · cost-conscious default</p>
          <p className="mt-2 text-[11px] leading-relaxed text-steel">The key is sent once to the protected function and stored in Supabase Vault. It is never written to the public website or shown again after saving. API usage is billed by OpenAI separately from a ChatGPT subscription.</p>
        </div>
        <button type="button" onClick={() => void refreshStatus()} className="mt-4 text-[10px] text-flame hover:text-ivory">Refresh connection status</button>
      </section>

      <section className="glass-dark rounded-2xl border border-flame/20 p-6 md:p-8">
        <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full border border-flame/30 bg-flame/10 text-flame"><FileText size={18} /></span><div><p className="font-tech text-[9px] uppercase tracking-widest text-flame">Book knowledge</p><h2 className="font-display text-2xl text-ivory">Give characters the manuscript.</h2></div></div>
        <p className="mt-4 text-xs leading-relaxed text-steel">Upload the full book. The file is stored privately and its text is split into chapter sections. Reader chat only retrieves sections up to the chapter they enter.</p>
        <form onSubmit={indexBook} className="mt-6 space-y-4">
          <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">Book</span><select required value={bookId} onChange={e => setBookId(e.target.value)} className="console-input"><option value="">Choose a book</option>{books.map(book => <option key={book.id} value={book.id}>{book.title}</option>)}</select></label>
          <label className="block"><span className="mb-2 block font-tech text-[9px] uppercase tracking-widest text-steel">Manuscript file</span><span className="flex items-center gap-3 rounded-xl border border-dashed border-flame/30 bg-black/20 px-4 py-4 text-sm text-ivory"><Upload size={17} className="text-flame" /><span className="min-w-0 flex-1 truncate">{file?.name || "Choose PDF, DOCX, ePub, TXT or MD"}</span><input type="file" accept=".pdf,.docx,.epub,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/epub+zip,text/plain,text/markdown" onChange={chooseFile} className="sr-only" /></span></label>
          <p className="text-[10px] text-steel">Maximum 20 MB. Chapter headings such as “Chapter 1” or “Chapter One” are detected automatically. A file without chapter headings is treated as one section.</p>
          <button disabled={busy || !bookId || !file} className="inline-flex items-center gap-2 rounded-full border border-flame bg-flame/15 px-6 py-3.5 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/25 disabled:opacity-40">{busy ? "Reading and indexing…" : "Upload and index book →"}</button>
        </form>
        {sourceInfo && <div className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-400/5 p-4"><div className="flex items-center gap-2 text-emerald-300"><BadgeCheck size={15} /><span className="font-tech text-[9px] uppercase tracking-widest">Manuscript indexed</span></div><p className="mt-2 break-words text-sm text-ivory">{sourceInfo.file_name}</p><p className="mt-1 text-[10px] text-steel">{sourceInfo.chapter_count > 0 ? `${sourceInfo.chapter_count} chapters · ` : "Chapter structure not detected · "}{new Date(sourceInfo.indexed_at).toLocaleDateString()}</p>
          <p className={`mt-2 text-[10px] ${sourceInfo.spoiler_safe ? "text-emerald-300" : "text-amber-200"}`}>{sourceInfo.spoiler_safe ? "Reader spoiler guard ready" : "Reader AI locked until chapter headings are detected"}</p></div>}
      </section>

      {error && <p role="alert" className="xl:col-span-2 rounded-xl border border-red-400/20 bg-red-400/5 px-4 py-3 text-sm text-red-200">{error}</p>}
      {notice && <p role="status" className="xl:col-span-2 rounded-xl border border-flame/20 bg-flame/10 px-4 py-3 text-sm text-flame">{notice}</p>}

      <section className="xl:col-span-2 rounded-2xl border border-ivory/10 p-6">
        <h3 className="font-display text-2xl text-ivory">Character personalities</h3>
        <p className="mt-2 text-sm leading-relaxed text-steel">Open the AI Characters tab to edit each character's personality, speech style, background and opening greeting. You can paste a detailed personality prompt there; book knowledge is added from the manuscript above.</p>
      </section>
    </div>
  );
}
