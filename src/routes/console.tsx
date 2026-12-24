import { useCallback, useEffect, useMemo, useState, type FormEvent, type ChangeEvent } from "react";
import { Link } from "@tanstack/react-router";
import { Receipt, Trash2, BookOpen, Bot, LayoutDashboard, Plus, Save, Upload, Users, Eye, EyeOff, ArrowLeft, Sparkles, Wrench } from "lucide-react";
import { CharacterReferences } from "@/components/CharacterReferences";
import { AuthorSales } from "@/components/AuthorSales";
import { SaleFile } from "@/components/SaleFile";
import { DeveloperPanel } from "@/components/DeveloperPanel";
import { useOpenQuestions } from "@/lib/open-questions";
import { AuthorAISettings } from "@/components/AuthorAISettings";
import { supabase } from "@/lib/supabase";
import { useQueryClient } from "@tanstack/react-query";
import { bookLinks, coverUrl, isWebUrl, type BookLink } from "@/lib/books";
import { BookCover } from "@/components/BookCover";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";

const db = supabase as any;
type BookRow = { id: string; slug: string; title: string; subtitle: string | null; genre: string; short_blurb: string; description: string; tags: string[]; tropes: string[]; hero_hook: string | null; external_links: unknown; cover_path: string | null; external_reading_url: string | null; publication_status: string; is_for_sale: boolean; price_minor: number | null; currency: string; is_published: boolean; is_featured: boolean; manuscript_path: string | null };
type CharacterRow = { id: string; book_id: string | null; name: string; slug: string; role_label: string; description: string; persona_prompt: string; greeting: string; avatar_path: string | null; is_active: boolean; sort_order: number };

function AuthorConsole() {
  const { user, profile, role, isDeveloper } = useAuth();
  const openQuestions = useOpenQuestions(role === "author");
  const [tab, setTab] = useState<"overview" | "books" | "characters" | "ai" | "sales" | "developer">("overview");
  const [books, setBooks] = useState<BookRow[]>([]);
  const [characters, setCharacters] = useState<CharacterRow[]>([]);
  const [selectedBook, setSelectedBook] = useState<string>("");
  const [selectedCharacter, setSelectedCharacter] = useState<string>("");
  const [bookForm, setBookForm] = useState({ title: "", slug: "", subtitle: "", genre: "Romance", short_blurb: "", description: "", tags: "", tropes: "", hero_hook: "", cover_path: "", links: "", publication_status: "ongoing", is_for_sale: false, price: "", currency: "NGN", is_published: false, is_featured: false });
  const [characterForm, setCharacterForm] = useState({ book_id: "", name: "", slug: "", role_label: "", description: "", persona_prompt: "", greeting: "The story is yours. What would you like to know?", avatar_path: "", is_active: true, sort_order: "0" });
  const [manuscript, setManuscript] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const queryClient = useQueryClient();

  const load = useCallback(async () => {
    const [{ data: bookRows, error: bookError }, { data: characterRows, error: characterError }] = await Promise.all([
      db.from("books").select("*").order("created_at", { ascending: false }),
      db.from("ai_characters").select("*").order("sort_order"),
    ]);
    if (bookError || characterError) { setError(bookError?.message || characterError?.message || "Could not load console data."); return; }
    setBooks((bookRows ?? []) as BookRow[]);
    setCharacters((characterRows ?? []) as CharacterRow[]);
  }, []);

  useEffect(() => { if (role === "author") void load(); }, [load, role]);

  const currentBook = useMemo(() => books.find(book => book.id === selectedBook) ?? null, [books, selectedBook]);
  const currentCharacter = useMemo(() => characters.find(character => character.id === selectedCharacter) ?? null, [characters, selectedCharacter]);

  function editBook(book: BookRow | null) {
    setSelectedBook(book?.id ?? "");
    setBookForm(book ? {
      title: book.title, slug: book.slug, subtitle: book.subtitle ?? "", genre: book.genre, short_blurb: book.short_blurb,
      description: book.description, tags: (book.tags ?? []).join(", "), tropes: (book.tropes ?? []).join(", "), hero_hook: book.hero_hook ?? "", cover_path: book.cover_path ?? "",
      links: bookLinks(book).map(link => `${link.platform} | ${link.url}${link.kind === "reading" ? "" : ` | ${link.kind}`}`).join("\n"), publication_status: book.publication_status,
      is_for_sale: book.is_for_sale, price: book.price_minor == null ? "" : String(book.price_minor / 100),
      currency: book.currency || "NGN", is_published: book.is_published, is_featured: book.is_featured,
    } : { title: "", slug: "", subtitle: "", genre: "Romance", short_blurb: "", description: "", tags: "", tropes: "", hero_hook: "", cover_path: "", links: "", publication_status: "ongoing", is_for_sale: false, price: "", currency: "NGN", is_published: false, is_featured: false });
    setManuscript(null); setNotice(""); setError("");
  }

  function editCharacter(character: CharacterRow | null) {
    setSelectedCharacter(character?.id ?? "");
    setCharacterForm(character ? {
      book_id: character.book_id ?? "", name: character.name, slug: character.slug, role_label: character.role_label,
      description: character.description, persona_prompt: character.persona_prompt, greeting: character.greeting,
      avatar_path: character.avatar_path ?? "", is_active: character.is_active, sort_order: String(character.sort_order),
    } : { book_id: "", name: "", slug: "", role_label: "", description: "", persona_prompt: "", greeting: "The story is yours. What would you like to know?", avatar_path: "", is_active: true, sort_order: String(characters.length) });
    setNotice(""); setError("");
  }

  async function saveBook(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true); setError(""); setNotice("");
    const rawPrice = bookForm.price.trim();
    const priceValue = rawPrice === "" ? null : Number(rawPrice);
    if (rawPrice !== "" && (!Number.isFinite(priceValue) || priceValue === null || priceValue <= 0)) {
      setError("Enter a valid price greater than zero, or clear the price while the book is not for sale.");
      setBusy(false);
      return;
    }
    if (bookForm.is_for_sale && priceValue === null) {
      setError("Add a price before marking this book as for sale.");
      setBusy(false);
      return;
    }
    const links: BookLink[] = [];
    for (const line of bookForm.links.split("\n").map(item => item.trim()).filter(Boolean)) {
      const [platform, url, kind] = line.split("|").map(item => item.trim());
      if (!platform || !url || !isWebUrl(url)) {
        setError(`Write each link as "Platform | https://…". Check: ${line}`);
        setBusy(false);
        return;
      }
      links.push({ platform, url, kind: kind || "reading" });
    }
    const priceMinor = priceValue === null ? null : Math.round(priceValue * 100);
    const payload = {
      title: bookForm.title.trim(), slug: bookForm.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      subtitle: bookForm.subtitle.trim() || null, genre: bookForm.genre.trim() || "Romance",
      short_blurb: bookForm.short_blurb.trim(), description: bookForm.description.trim(),
      tags: bookForm.tags.split(",").map(tag => tag.trim()).filter(Boolean),
      cover_path: bookForm.cover_path.trim() || null,
      tropes: bookForm.tropes.split(",").map(item => item.trim()).filter(Boolean), hero_hook: bookForm.hero_hook.trim() || null,
      external_links: links, external_reading_url: links.find(link => link.kind === "reading")?.url ?? null,
      publication_status: bookForm.publication_status, is_for_sale: bookForm.is_for_sale,
      price_minor: priceMinor,
      currency: bookForm.currency, is_published: bookForm.is_published, is_featured: bookForm.is_featured,
      author_id: user.id, author_name: "Yakira Springs",
    };
    const result = selectedBook
      ? await db.from("books").update(payload).eq("id", selectedBook).select("id").single()
      : await db.from("books").insert(payload).select("id").single();
    if (result.error) { setError(result.error.message); setBusy(false); return; }
    const bookId = result.data.id as string;
    if (manuscript) {
      const ext = manuscript.name.toLowerCase().endsWith(".epub") ? "epub" : manuscript.name.toLowerCase().endsWith(".pdf") ? "pdf" : "";
      if (!ext) { setError("Upload a PDF or ePub file."); setBusy(false); return; }
      const path = `${user.id}/${bookId}/${Date.now()}-${manuscript.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
      const { error: uploadError } = await db.storage.from("book-manuscripts").upload(path, manuscript, { upsert: true, contentType: ext === "pdf" ? "application/pdf" : "application/epub+zip" });
      if (uploadError) { setError("Book details saved, but manuscript upload failed: " + uploadError.message); setBusy(false); await load(); return; }
      const { error: pathError } = await db.from("books").update({ manuscript_path: path }).eq("id", bookId);
      if (pathError) { setError("Manuscript uploaded but its path could not be saved: " + pathError.message); setBusy(false); return; }
    }
    setNotice("Book saved.");
    void queryClient.invalidateQueries({ queryKey: ["books"] });
    await load();
    setSelectedBook(bookId);
    setBusy(false);
  }

  async function saveCharacter(event: FormEvent) {
    event.preventDefault();
    if (!user) return;
    setBusy(true); setError(""); setNotice("");
    const payload = {
      book_id: characterForm.book_id || null, name: characterForm.name.trim(),
      slug: characterForm.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
      role_label: characterForm.role_label.trim(), description: characterForm.description.trim(),
      persona_prompt: characterForm.persona_prompt.trim(), greeting: characterForm.greeting.trim(),
      avatar_path: characterForm.avatar_path.trim() || null, is_active: characterForm.is_active,
      sort_order: Number(characterForm.sort_order) || 0,
    };
    const result = selectedCharacter
      ? await db.from("ai_characters").update(payload).eq("id", selectedCharacter)
      : await db.from("ai_characters").insert(payload);
    if (result.error) setError(result.error.message);
    else { setNotice("Character saved."); await load(); }
    setBusy(false);
  }

  async function deleteBook() {
    if (!currentBook) return;
    if (!window.confirm(`Delete “${currentBook.title}” for good? Its indexed manuscript, comments and ratings go with it. This can’t be undone. To only hide it, untick Published instead.`)) return;
    setBusy(true); setError(""); setNotice("");
    const { data: sources } = await db.from("book_ai_sources").select("storage_path").eq("book_id", currentBook.id);
    const { data: sale } = await db.from("book_files").select("manuscript_path").eq("book_id", currentBook.id).maybeSingle();
    const { data: removed, error: deleteError } = await db.from("books").delete().eq("id", currentBook.id).select("id");
    if (deleteError || !removed?.length) {
      setError(deleteError?.code === "23503" ? "This book has purchase records, so it can’t be deleted. Untick Published to hide it." : deleteError?.message || "The book was not deleted.");
      setBusy(false);
      return;
    }
    // Only files uploaded through the site live in storage; bundled and linked covers are left alone.
    const manuscripts = [currentBook.manuscript_path, ...(sources ?? []).map((row: { storage_path: string }) => row.storage_path)].filter(Boolean);
    const cover = currentBook.cover_path && currentBook.cover_path.startsWith(`${user?.id}/`) ? currentBook.cover_path : null;
    let leftover = false;
    if (manuscripts.length) leftover = Boolean((await db.storage.from("book-manuscripts").remove(manuscripts)).error);
    if (cover) leftover = Boolean((await db.storage.from("book-covers").remove([cover])).error) || leftover;
    if (sale) leftover = Boolean((await db.storage.from("book-downloads").remove([sale.manuscript_path])).error) || leftover;
    editBook(null);
    setNotice(leftover ? "Book deleted, but some of its uploaded files could not be removed." : "Book deleted.");
    void queryClient.invalidateQueries({ queryKey: ["books"] });
    await load();
    setBusy(false);
  }

  async function deleteCharacter() {
    if (!currentCharacter) return;
    if (!window.confirm(`Delete ${currentCharacter.name} for good? This can’t be undone. To only hide the character, untick “Show this character” instead.`)) return;
    setBusy(true); setError(""); setNotice("");
    const { data: removed, error: deleteError } = await db.from("ai_characters").delete().eq("id", currentCharacter.id).select("id");
    if (deleteError || !removed?.length) setError(deleteError?.message || "The character was not deleted.");
    else { editCharacter(null); setNotice("Character deleted."); await load(); }
    setBusy(false);
  }

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !user) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) { setError("Choose a JPG, PNG, WebP or AVIF image."); return; }
    if (file.size > 8 * 1024 * 1024) { setError("The cover must be 8 MB or smaller."); return; }
    setBusy(true); setError(""); setNotice("");
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const { error: uploadError } = await db.storage.from("book-covers").upload(path, file, { contentType: file.type });
    if (uploadError) setError("The cover did not upload: " + uploadError.message);
    else { setBookForm(v => ({ ...v, cover_path: path })); setNotice("Cover uploaded. Save the book to publish it."); }
    setBusy(false);
  }

  async function uploadManuscript(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    const valid = file.name.toLowerCase().endsWith(".pdf") || file.name.toLowerCase().endsWith(".epub");
    if (!valid) { setError("Choose a PDF or ePub file."); event.target.value = ""; return; }
    if (file.size > 20 * 1024 * 1024) { setError("File must be 20 MB or smaller (the storage limit)."); event.target.value = ""; return; }
    setManuscript(file); setError(""); event.target.value = "";
  }

  if (role !== "author") return <section className="min-h-[70vh] pt-40 px-6 text-center"><h1 className="font-display text-4xl text-ink">Author access only.</h1><p className="mt-3 text-sm text-subtle">This console is reserved for the Yakira Springs author account.</p><Link to="/group-chat" className="mt-7 inline-flex text-brand">Back to the reader room →</Link></section>;

  return (
    <section className="min-h-[80vh] pt-36 pb-24 px-5">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div><Link to="/" className="inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-subtle hover:text-brand"><ArrowLeft size={12} /> Website</Link><p className="mt-5 font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Yakira Springs · Author console</p><h1 className="mt-2 font-display text-4xl md:text-6xl text-ink">The author's desk.</h1><p className="mt-2 text-sm text-ink/55">Manage your library and the characters who live inside it.</p></div>
          <div className="rounded-full border border-brand/25 bg-brand/10 px-4 py-2 font-tech text-[11px] uppercase tracking-widest text-brand">{isDeveloper ? "Developer account" : "Author account"}</div>
        </div>

        <div className="mt-9 flex flex-wrap gap-2 border-b border-ink/10 pb-3">
          {([{ id: "overview", label: "Overview", icon: LayoutDashboard }, { id: "books", label: "Books", icon: BookOpen }, { id: "characters", label: "AI Characters", icon: Bot }, { id: "ai", label: "AI Settings", icon: Sparkles }, { id: "sales", label: "Sales", icon: Receipt }, ...(isDeveloper ? [{ id: "developer" as const, label: "Developer", icon: Wrench }] : [])] as const).map(item => { const Icon = item.icon; return <button key={item.id} onClick={() => setTab(item.id)} className={`inline-flex items-center gap-2 rounded-full border px-5 py-3 font-tech text-[11px] uppercase tracking-widest transition-colors ${tab === item.id ? "border-brand/50 bg-brand/15 text-ink" : "border-ink/10 text-subtle hover:text-ink"}`}><Icon size={14} />{item.label}</button>; })}
        </div>

        {error && <p role="alert" className="mt-5 rounded-xl border border-red-600/20 bg-red-600/5 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-brand/20 bg-brand/10 px-4 py-3 text-sm text-brand">{notice}</p>}

        {openQuestions > 0 && <Link to="/questions" className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-brand bg-brand/10 px-4 py-4 text-sm font-semibold text-ink"><span>{openQuestions === 1 ? "1 reader question is waiting for your answer." : `${openQuestions} reader questions are waiting for your answer.`}</span><span className="shrink-0 text-brand">Answer →</span></Link>}

        {tab === "developer" && isDeveloper && <DeveloperPanel />}
        {tab === "overview" && <div className="mt-8">
          <div className="grid gap-4 sm:grid-cols-3">
            {[{ label: "Books in library", value: books.length, icon: BookOpen }, { label: "Characters available", value: characters.filter(c => c.is_active).length, icon: Bot }, { label: "Hidden characters", value: characters.filter(c => !c.is_active).length, icon: Users }].map(card => { const Icon = card.icon; return <div key={card.label} className="panel rounded-2xl border border-brand/15 p-6"><Icon size={18} className="text-brand" /><p className="mt-5 font-display text-4xl text-ink">{card.value}</p><p className="mt-1 font-tech text-[11px] uppercase tracking-widest text-subtle">{card.label}</p></div>; })}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <button onClick={() => { setTab("books"); editBook(null); }} className="rounded-2xl border border-ink/10 bg-card/70 p-6 text-left hover:border-brand/40"><BookOpen className="text-brand" /><h2 className="mt-4 font-display text-2xl text-ink">Add a book</h2><p className="mt-2 text-xs text-subtle">Create a new title, edit its details, attach a manuscript and set its price.</p></button>
            <button onClick={() => { setTab("characters"); editCharacter(null); }} className="rounded-2xl border border-ink/10 bg-card/70 p-6 text-left hover:border-brand/40"><Bot className="text-brand" /><h2 className="mt-4 font-display text-2xl text-ink">Create a character</h2><p className="mt-2 text-xs text-subtle">Add a character profile, voice, story context and opening greeting.</p></button>
          </div>
          <div className="mt-6 rounded-2xl border border-ink/10 p-6"><h2 className="font-display text-2xl text-ink">Reader community</h2><p className="mt-2 text-sm text-subtle">Review and answer lasting reader questions from the Q&A board.</p><Link to="/questions" className="mt-4 inline-flex text-xs text-brand">Open reader Q&A →</Link></div>
        </div>}

        {tab === "ai" && <AuthorAISettings />}
        {tab === "sales" && <AuthorSales />}

        {tab === "books" && <div className="mt-8 grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-ink/10 bg-card/60 p-4">
            <button onClick={() => editBook(null)} className="mb-4 flex w-full items-center justify-center gap-2 rounded-full border border-brand/40 bg-brand/10 py-3 font-tech text-[11px] uppercase tracking-widest text-ink"><Plus size={14} /> New book</button>
            <div className="space-y-2">{books.map(book => <button key={book.id} onClick={() => editBook(book)} className={`w-full rounded-xl border p-3 text-left transition-colors ${selectedBook === book.id ? "border-brand/40 bg-brand/10" : "border-transparent hover:border-ink/10 hover:bg-paper"}`}><p className="text-sm text-ink">{book.title}</p><p className="mt-1 text-[11px] text-subtle">{book.is_published ? "Published" : "Draft"} · {book.publication_status}</p></button>)}</div>
          </aside>
          <form onSubmit={saveBook} className="rounded-2xl border border-ink/10 bg-card/50 p-5 md:p-7">
            <div className="flex items-center justify-between gap-3"><h2 className="font-display text-3xl text-ink">{selectedBook ? "Edit book" : "Create book"}</h2>{currentBook && <span className="text-[11px] text-subtle">ID · {currentBook.id.slice(0,8)}</span>}</div>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label="Title"><input required value={bookForm.title} onChange={e => setBookForm(v => ({...v,title:e.target.value}))} className="console-input" /></Field>
              <Field label="URL slug"><input required value={bookForm.slug} onChange={e => setBookForm(v => ({...v,slug:e.target.value}))} placeholder="my-book-title" className="console-input" /></Field>
              <Field label="Subtitle"><input value={bookForm.subtitle} onChange={e => setBookForm(v => ({...v,subtitle:e.target.value}))} className="console-input" /></Field>
              <Field label="Genre"><input value={bookForm.genre} onChange={e => setBookForm(v => ({...v,genre:e.target.value}))} className="console-input" /></Field>
              <div className="flex gap-4 md:col-span-2">
                <div className="h-36 w-24 shrink-0 overflow-hidden rounded-lg border border-ink/10"><BookCover src={coverUrl(bookForm.cover_path)} title={bookForm.title || "No cover yet"} eager /></div>
                <div className="min-w-0 flex-1 space-y-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-brand/40 bg-brand/10 px-4 py-2 text-xs text-ink"><Upload size={14} /> {bookForm.cover_path ? "Replace cover" : "Upload cover"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadCover} disabled={busy} className="sr-only" /></label>
                  <Field label="Cover image URL or storage path"><input value={bookForm.cover_path} onChange={e => setBookForm(v => ({...v,cover_path:e.target.value}))} className="console-input" /></Field>
                </div>
              </div>
              <div className="md:col-span-2"><Field label="Reading links (one per line: Platform | https://…)"><textarea rows={4} value={bookForm.links} onChange={e => setBookForm(v => ({...v,links:e.target.value}))} placeholder="GoodNovel | https://www.goodnovel.com/book/…" className="console-input" /></Field></div>
              <Field label="Tropes (comma-separated)"><input value={bookForm.tropes} onChange={e => setBookForm(v => ({...v,tropes:e.target.value}))} className="console-input" /></Field>
              <Field label="Story hook (inside the opening book)"><input value={bookForm.hero_hook} onChange={e => setBookForm(v => ({...v,hero_hook:e.target.value}))} className="console-input" /></Field>
              <Field label="Publication status"><select value={bookForm.publication_status} onChange={e => setBookForm(v => ({...v,publication_status:e.target.value}))} className="console-input"><option value="ongoing">Ongoing</option><option value="completed">Completed</option><option value="hiatus">Hiatus</option></select></Field>
              <Field label="Tags (comma-separated)"><input value={bookForm.tags} onChange={e => setBookForm(v => ({...v,tags:e.target.value}))} className="console-input" /></Field>
              <div className="md:col-span-2"><Field label="Short blurb"><textarea rows={2} value={bookForm.short_blurb} onChange={e => setBookForm(v => ({...v,short_blurb:e.target.value}))} className="console-input" /></Field></div>
              <div className="md:col-span-2"><Field label="Full description"><textarea rows={5} value={bookForm.description} onChange={e => setBookForm(v => ({...v,description:e.target.value}))} className="console-input" /></Field></div>
            </div>
            <div className="md:col-span-2 rounded-xl border border-brand/25 bg-brand/[0.04] p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div><p className="font-tech text-[11px] uppercase tracking-widest text-brand">Pricing & availability</p><p className="mt-2 max-w-xl text-xs leading-relaxed text-subtle">Set the price whenever you are ready. Leave it blank while the price is undecided. To sell a book, set a price, add the file buyers download, and tick For sale.</p></div>
                  <label className="inline-flex shrink-0 items-center gap-2 text-xs text-ink/80"><input type="checkbox" checked={bookForm.is_for_sale} onChange={e => setBookForm(v => ({...v,is_for_sale:e.target.checked}))} className="accent-brand" /> For sale</label>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Field label="Currency"><select value={bookForm.currency} onChange={e => setBookForm(v => ({...v,currency:e.target.value}))} className="console-input"><option value="NGN">NGN · Naira</option><option value="USD">USD</option></select></Field>
                  <Field label={`Price (${bookForm.currency})`}><input type="number" min="0" step="0.01" value={bookForm.price} onChange={e => setBookForm(v => ({...v,price:e.target.value}))} placeholder="Leave blank until decided" className="console-input" /></Field>
                </div>
                {bookForm.is_for_sale && !bookForm.price.trim() && <p className="mt-3 text-xs text-amber-700">Enter a price before saving this book as for sale.</p>}
                <p className="mt-3 text-[11px] text-subtle">No money can be collected until Paystack is connected with a live key. US dollar sales need Paystack’s approval first.</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-4">{[{key:"is_published",label:"Published"},{key:"is_featured",label:"Featured"}].map(item => <label key={item.key} className="flex items-center gap-2 text-xs text-ink/75"><input type="checkbox" checked={bookForm[item.key as keyof typeof bookForm] as boolean} onChange={e => setBookForm(v => ({...v,[item.key]:e.target.checked}))} className="accent-brand" />{item.label}</label>)}</div>
            {currentBook && user ? <SaleFile key={currentBook.id} bookId={currentBook.id} userId={user.id} /> : <p className="mt-4 text-xs text-subtle">Save the book first, then add the file buyers download.</p>}
            <div className="mt-6 rounded-xl border border-dashed border-brand/30 bg-brand/[0.04] p-4"><p className="font-tech text-[11px] uppercase tracking-widest text-brand">PDF / ePub manuscript</p><label className="mt-3 flex cursor-pointer items-center gap-3 text-sm text-ink"><Upload size={16} className="text-brand" /><span>{manuscript?.name || (currentBook?.manuscript_path ? "Replace attached manuscript" : "Choose a PDF or ePub file")}</span><input type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" onChange={uploadManuscript} className="sr-only" /></label><p className="mt-2 text-[11px] text-subtle">Private author-only storage. Maximum 20 MB per file.</p>{currentBook?.manuscript_path && <p className="mt-2 break-all text-[11px] text-subtle">Stored: {currentBook.manuscript_path}</p>}</div>
            <button disabled={busy} className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand bg-brand px-7 py-3.5 font-tech text-[11px] uppercase tracking-widest text-white disabled:opacity-40"><Save size={14} />{busy ? "Saving…" : "Save book"}</button>
            {currentBook && <button type="button" onClick={() => void deleteBook()} disabled={busy} className="ml-3 inline-flex items-center gap-2 rounded-full border border-red-600/30 px-6 py-3.5 text-[11px] uppercase tracking-widest text-red-700 hover:bg-red-600/5 disabled:opacity-40"><Trash2 size={14} />Delete book</button>}
          </form>
        </div>}

        {tab === "characters" && <div className="mt-8 grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <aside className="rounded-2xl border border-ink/10 bg-card/60 p-4">
            <button onClick={() => editCharacter(null)} className="mb-4 flex w-full items-center justify-center gap-2 rounded-full border border-brand/40 bg-brand/10 py-3 font-tech text-[11px] uppercase tracking-widest text-ink"><Plus size={14} /> New character</button>
            <div className="space-y-2">{characters.map(character => <button key={character.id} onClick={() => editCharacter(character)} className={`w-full rounded-xl border p-3 text-left transition-colors ${selectedCharacter === character.id ? "border-brand/40 bg-brand/10" : "border-transparent hover:border-ink/10 hover:bg-paper"}`}><p className="text-sm text-ink">{character.name}</p><p className="mt-1 text-[11px] text-subtle">{character.role_label || "Character"} · {character.is_active ? "Visible" : "Hidden"}</p></button>)}</div>
          </aside>
          <form onSubmit={saveCharacter} className="rounded-2xl border border-ink/10 bg-card/50 p-5 md:p-7">
            <h2 className="font-display text-3xl text-ink">{selectedCharacter ? "Edit AI character" : "Create AI character"}</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <Field label="Name"><input required value={characterForm.name} onChange={e => setCharacterForm(v => ({...v,name:e.target.value}))} className="console-input" /></Field>
              <Field label="URL slug"><input required value={characterForm.slug} onChange={e => setCharacterForm(v => ({...v,slug:e.target.value}))} className="console-input" /></Field>
              <Field label="Role / tagline"><input value={characterForm.role_label} onChange={e => setCharacterForm(v => ({...v,role_label:e.target.value}))} className="console-input" /></Field>
              <Field label="Linked book"><select value={characterForm.book_id} onChange={e => setCharacterForm(v => ({...v,book_id:e.target.value}))} className="console-input"><option value="">No linked book</option>{books.map(book => <option key={book.id} value={book.id}>{book.title}</option>)}</select></Field>
              <div className="md:col-span-2"><Field label="Character bio"><textarea rows={3} value={characterForm.description} onChange={e => setCharacterForm(v => ({...v,description:e.target.value}))} className="console-input" /></Field></div>
              <div className="md:col-span-2"><Field label="Personality, voice and character prompt"><textarea required rows={6} value={characterForm.persona_prompt} onChange={e => setCharacterForm(v => ({...v,persona_prompt:e.target.value}))} placeholder="Describe the character's voice, knowledge, boundaries, story facts and how they speak…" className="console-input" /></Field></div>
              <div className="md:col-span-2"><Field label="Opening greeting"><textarea rows={2} value={characterForm.greeting} onChange={e => setCharacterForm(v => ({...v,greeting:e.target.value}))} className="console-input" /></Field></div>
              <Field label="Avatar URL or storage path"><input value={characterForm.avatar_path} onChange={e => setCharacterForm(v => ({...v,avatar_path:e.target.value}))} className="console-input" /></Field>
              <Field label="Display order"><input type="number" value={characterForm.sort_order} onChange={e => setCharacterForm(v => ({...v,sort_order:e.target.value}))} className="console-input" /></Field>
            </div>
            <label className="mt-5 inline-flex items-center gap-2 text-xs text-ink/75"><input type="checkbox" checked={characterForm.is_active} onChange={e => setCharacterForm(v => ({...v,is_active:e.target.checked}))} className="accent-brand" /> Show this character to signed-in readers</label>
            <div className="mt-6"><button disabled={busy} className="inline-flex items-center gap-2 rounded-full border border-brand bg-brand px-7 py-3.5 font-tech text-[11px] uppercase tracking-widest text-white disabled:opacity-40"><Save size={14} />{busy ? "Saving…" : "Save character"}</button>{currentCharacter && <button type="button" onClick={() => void deleteCharacter()} disabled={busy} className="ml-3 inline-flex items-center gap-2 rounded-full border border-red-600/30 px-6 py-3.5 text-[11px] uppercase tracking-widest text-red-700 hover:bg-red-600/5 disabled:opacity-40"><Trash2 size={14} />Delete character</button>}</div>
          </form>
          {currentCharacter && <div className="lg:col-start-2"><CharacterReferences key={currentCharacter.id} characterId={currentCharacter.id} /></div>}
        </div>}
      </div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: import("react").ReactNode }) {
  return <label className="block"><span className="mb-2 block font-tech text-[11px] uppercase tracking-widest text-subtle">{label}</span>{children}</label>;
}

export function ConsolePage() {
  return <AuthWall><AuthorConsole /></AuthWall>;
}
