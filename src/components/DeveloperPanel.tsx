import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BadgeCheck, Eye, EyeOff, KeyRound, LockKeyhole, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { functionError } from "@/lib/function-error";

const db = supabase as any;
type Person = { id: string; email: string; name: string | null; joined: string; lastSignIn: string | null; role: "reader" | "author" | "developer" };
type Overview = {
  aiKey: boolean; messagesToday: number; siteLimit: number; openQuestions: number; testPurchases: number; livePurchases: number;
  charactersWithoutStory: string[]; charactersWithoutPicture: string[]; booksWithoutCover: string[]; saleBooksWithoutFile: string[]; people: Person[];
};

const day = (value: string | null) => value ? new Date(value).toLocaleDateString() : "never";

export function DeveloperPanel() {
  const [data, setData] = useState<Overview | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data: overview, error: loadError } = await db.rpc("dev_overview");
    if (loadError) setError(loadError.message); else setData(overview as Overview);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(action: () => Promise<string | null>, done: string) {
    setBusy(true); setError(""); setNotice("");
    const failure = await action();
    if (failure) setError(failure); else { setNotice(done); await load(); }
    setBusy(false);
  }

  function saveKey(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const { data: reply, error: invokeError } = await supabase.functions.invoke("yakira-ai", { body: { action: "configure", apiKey: apiKey.trim() } });
      const failure = await functionError(reply, invokeError, "The API key could not be saved.");
      if (!failure) setApiKey("");
      return failure;
    }, "API key saved securely in Supabase Vault.");
  }

  function setAuthor(person: Person, isAuthor: boolean) {
    const question = isAuthor
      ? `Give ${person.email} full author access? They can edit books and characters, see sales and answer readers.`
      : `Remove author access from ${person.email}?`;
    if (!window.confirm(question)) return;
    void run(async () => (await db.rpc("dev_set_author", { p_user_id: person.id, p_is_author: isAuthor })).error?.message ?? null,
      isAuthor ? `${person.email} is now an author.` : `${person.email} is now a reader.`);
  }

  if (!data) return <p role={error ? "alert" : "status"} className="mt-8 text-sm text-subtle">{error || "Loading developer tools…"}</p>;

  const checks: [string, string[]][] = [
    ["Characters with no story uploaded", data.charactersWithoutStory],
    ["Characters with no picture", data.charactersWithoutPicture],
    ["Published books with no cover", data.booksWithoutCover],
    ["Books for sale with no file for buyers", data.saleBooksWithoutFile],
  ];
  const stats: [string, string | number][] = [
    ["Character messages today", `${data.messagesToday} / ${data.siteLimit}`],
    ["Unanswered questions", data.openQuestions],
    ["Test purchases", data.testPurchases],
    ["Real purchases", data.livePurchases],
  ];
  const small = "rounded-full border border-brand px-4 py-2.5 text-xs text-ink disabled:opacity-40";

  return (
    <div className="mt-8 space-y-6">
      {error && <p role="alert" className="rounded-xl border border-red-600/20 bg-red-600/5 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-brand/20 bg-brand/10 px-4 py-3 text-sm text-brand">{notice}</p>}

      <section className="rounded-2xl border border-brand/20 p-5 md:p-7">
        <div className="flex items-center gap-3"><KeyRound size={18} className="text-brand" /><h2 className="font-display text-2xl text-ink">OpenAI API key</h2></div>
        <p className="mt-3 flex items-center gap-2 text-xs">{data.aiKey ? <><BadgeCheck size={15} className="text-emerald-600" /><span className="text-emerald-700">Key connected</span></> : <><LockKeyhole size={15} className="text-amber-700" /><span className="text-amber-700">No key yet</span></>}</p>
        <form onSubmit={saveKey} className="mt-4 space-y-3">
          <span className="flex items-center gap-2 rounded-xl border border-ink/10 bg-secondary/70 px-3"><input required aria-label="OpenAI API key" value={apiKey} onChange={e => setApiKey(e.target.value)} type={showKey ? "text" : "password"} autoComplete="off" placeholder={data.aiKey ? "Paste a replacement key" : "sk-…"} className="min-w-0 flex-1 bg-transparent py-3.5 text-base text-ink outline-none sm:text-sm" /><button type="button" onClick={() => setShowKey(v => !v)} aria-label={showKey ? "Hide key" : "Show key"} className="p-3 text-subtle">{showKey ? <EyeOff size={16} /> : <Eye size={16} />}</button></span>
          <button disabled={busy || !apiKey.trim()} className="rounded-full bg-brand px-6 py-3 text-xs font-semibold text-white disabled:opacity-40">{data.aiKey ? "Replace key" : "Connect"}</button>
        </form>
        <p className="mt-3 text-[11px] leading-relaxed text-subtle">Stored encrypted and never shown again. Only developer accounts can set it.</p>
      </section>

      <section className="rounded-2xl border border-ink/10 p-5 md:p-7">
        <div className="flex items-center justify-between gap-3"><h2 className="font-display text-2xl text-ink">Site health</h2><button type="button" onClick={() => void load()} aria-label="Refresh" className="p-2 text-brand"><RefreshCw size={16} /></button></div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">{stats.map(([label, value]) => <div key={label} className="rounded-xl bg-secondary/70 p-4"><p className="font-display text-2xl text-ink">{value}</p><p className="mt-1 text-[11px] text-subtle">{label}</p></div>)}</div>
        <ul className="mt-4 space-y-2 text-sm text-ink">{checks.map(([label, items]) => <li key={label}><span className={items.length ? "text-amber-700" : "text-emerald-700"}>{items.length ? "●" : "✓"}</span> {label}: {items.length ? items.join(", ") : "none"}</li>)}</ul>
        <button type="button" disabled={busy} className={`mt-4 ${small}`} onClick={() => void run(async () => (await db.rpc("dev_reset_ai_usage")).error?.message ?? null, "Today's message counts are reset.")}>Reset today's message limits</button>
      </section>

      <section className="rounded-2xl border border-ink/10 p-5 md:p-7">
        <h2 className="font-display text-2xl text-ink">People and access</h2>
        <p className="mt-2 text-xs leading-relaxed text-subtle">To give Yakira author access, ask her to sign up with her own email, then press “Make author”.</p>
        <ul className="mt-4 divide-y divide-ink/10">{data.people.map(person => (
          <li key={person.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="break-all text-sm text-ink">{person.email}</p><p className="text-[11px] text-subtle">{person.name || "No name"} · {person.role} · joined {day(person.joined)} · last sign-in {day(person.lastSignIn)}</p></div>
            {person.role !== "developer" && <button type="button" disabled={busy} className={small} onClick={() => setAuthor(person, person.role !== "author")}>{person.role === "author" ? "Remove author" : "Make author"}</button>}
          </li>
        ))}</ul>
      </section>
    </div>
  );
}
