import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { MessageSquareText, Send, ShieldCheck, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";
import { questionsChanged } from "@/lib/open-questions";

const db = supabase as any;
type Question = { id: string; user_id: string; question: string; answer: string | null; status: string; created_at: string; answered_at: string | null };
type ProfileLite = { id: string; username: string; display_name: string; avatar_path: string | null };

function QuestionsBoard() {
  const { user, profile, role } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileLite>>({});
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    // Row-level security returns hidden questions to the author only.
    const { data, error: loadError } = await db.from("reader_questions").select("id,user_id,question,answer,status,created_at,answered_at").order("created_at", { ascending: false });
    if (loadError) { setError(loadError.message); return; }
    const rows = (data ?? []) as Question[];
    questionsChanged();
    // The author sees unanswered questions first.
    setQuestions(role === "author" ? [...rows].sort((a, b) => Number(b.status === "open") - Number(a.status === "open")) : rows);
    const ids = [...new Set(rows.map(row => row.user_id))];
    if (ids.length) {
      const { data: people } = await db.from("profiles").select("id,username,display_name,avatar_path").in("id", ids);
      setProfiles(Object.fromEntries((people ?? []).map((person: ProfileLite) => [person.id, person])));
    }
  }, [role]);

  useEffect(() => { void load(); }, [load]);

  async function ask(event: FormEvent) {
    event.preventDefault();
    if (!user || !draft.trim()) return;
    setBusy(true); setError(""); setNotice("");
    const { error: insertError } = await db.from("reader_questions").insert({ user_id: user.id, question: draft.trim() });
    if (insertError) setError(insertError.message);
    else { setDraft(""); setNotice("Your question is now in the reader Q&A."); await load(); }
    setBusy(false);
  }

  async function answer(question: Question) {
    if (!user || role !== "author") return;
    const value = (answers[question.id] ?? question.answer ?? "").trim();
    if (!value) { setError("Write an answer first."); return; }
    setBusy(true); setError(""); setNotice("");
    const { error: updateError } = await db.from("reader_questions").update({ answer: value, answered_by: user.id, status: question.status === "hidden" ? "hidden" : "answered", answered_at: question.answered_at ?? new Date().toISOString() }).eq("id", question.id);
    if (updateError) setError(updateError.message);
    else { setNotice("Answer saved."); setEditing(null); await load(); }
    setBusy(false);
  }

  async function setHidden(question: Question, hidden: boolean) {
    setBusy(true); setError(""); setNotice("");
    const status = hidden ? "hidden" : question.answer ? "answered" : "open";
    const { error: updateError } = await db.from("reader_questions").update({ status }).eq("id", question.id);
    if (updateError) setError(updateError.message);
    else { setNotice(hidden ? "Question hidden from readers." : "Question is visible again."); await load(); }
    setBusy(false);
  }

  return (
    <section className="min-h-[78vh] pt-36 pb-24 px-5">
      <div className="mx-auto max-w-5xl">
        <Link to="/group-chat" className="inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-subtle hover:text-brand"><ArrowLeft size={13} /> Reader room</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
          <div><p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">The author's desk</p><h1 className="mt-3 font-display text-4xl md:text-6xl text-ink">Reader Q&A.</h1><p className="mt-3 max-w-xl text-sm leading-relaxed text-ink/60">Ask about the books, characters, worlds and stories. Questions and answers stay here for other readers.</p></div>
          <div className="flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-2 font-tech text-[11px] uppercase tracking-widest text-brand"><MessageSquareText size={14} /> Persistent questions</div>
        </div>

        <form onSubmit={ask} className="panel mt-9 rounded-2xl border border-brand/20 p-5 md:p-7">
          <label className="block font-tech text-[11px] uppercase tracking-widest text-subtle">Ask Yakira Springs</label>
          <textarea required maxLength={1000} rows={3} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Your question about a book, character or story…" className="mt-3 w-full resize-y rounded-xl border border-ink/10 bg-secondary/70 px-4 py-4 text-sm text-ink outline-none placeholder:text-subtle/60 focus:border-brand/50" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><p className="text-[11px] text-subtle">Posting as @{profile?.username ?? "reader"}</p><button disabled={busy || !draft.trim()} className="inline-flex items-center gap-2 rounded-full border border-brand bg-brand px-6 py-3 font-tech text-[11px] uppercase tracking-widest text-white disabled:opacity-40"><Send size={13} /> Submit question</button></div>
        </form>

        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="mt-4 text-sm text-brand">{notice}</p>}

        <div className="mt-10 space-y-4">
          {questions.length === 0 ? <div className="rounded-2xl border border-ink/10 px-6 py-16 text-center"><p className="font-display text-3xl text-ink">The first question is yours.</p><p className="mt-2 text-sm text-subtle">Ask something the whole reader community might want to know.</p></div> :
            questions.map(question => {
              const asker = profiles[question.user_id];
              return <article key={question.id} className="rounded-2xl border border-brand/15 bg-card/70 p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-tech text-[11px] uppercase tracking-widest text-brand">@{asker?.username ?? "reader"}</p><time className="text-[11px] text-subtle">{new Date(question.created_at).toLocaleDateString()}</time></div>
                <h2 className="mt-3 font-sans text-base md:text-lg leading-relaxed text-ink">{question.question}</h2>
                {question.answer && editing !== question.id && <div className="mt-5 rounded-xl border border-brand/20 bg-brand/[0.06] p-5"><div className="flex items-center gap-2 font-tech text-[11px] uppercase tracking-widest text-brand"><ShieldCheck size={13} /> Yakira Springs replied</div><p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/85">{question.answer}</p></div>}
                {role === "author" && (!question.answer || editing === question.id) && <div className="mt-5"><textarea rows={3} value={answers[question.id] ?? question.answer ?? ""} onChange={e => setAnswers(current => ({ ...current, [question.id]: e.target.value }))} placeholder="Write the author's answer…" className="w-full rounded-xl border border-ink/10 bg-secondary/70 px-4 py-3 text-sm text-ink outline-none focus:border-brand/40" /><button onClick={() => void answer(question)} disabled={busy} className="mt-3 rounded-full border border-brand/40 px-5 py-2.5 font-tech text-[11px] uppercase tracking-widest text-brand hover:bg-brand/10 disabled:opacity-40">{question.answer ? "Save answer" : "Publish answer"}</button>{editing === question.id && <button type="button" onClick={() => { setEditing(null); setAnswers(current => { const next = { ...current }; delete next[question.id]; return next; }); }} className="ml-3 text-xs text-subtle underline">Cancel</button>}</div>}
                {role === "author" && <div className="mt-4 flex flex-wrap items-center gap-4 text-xs">
                  {question.answer && editing !== question.id && <button type="button" onClick={() => setEditing(question.id)} className="text-brand underline">Edit answer</button>}
                  <button type="button" onClick={() => void setHidden(question, question.status !== "hidden")} disabled={busy} className="text-subtle underline">{question.status === "hidden" ? "Show to readers" : "Hide question"}</button>
                  {question.status === "hidden" && <span className="text-subtle">Hidden: only you can see this.</span>}
                </div>}
              </article>;
            })}
        </div>
      </div>
    </section>
  );
}

export function QuestionsPage() {
  return <AuthWall><QuestionsBoard /></AuthWall>;
}
