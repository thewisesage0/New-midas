import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { MessageSquareText, Send, ShieldCheck, ArrowLeft } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { AuthWall } from "@/components/AuthWall";

const db = supabase as any;
type Question = { id: string; user_id: string; question: string; answer: string | null; status: string; created_at: string; answered_at: string | null };
type ProfileLite = { id: string; username: string; display_name: string; avatar_path: string | null };

function QuestionsBoard() {
  const { user, profile, role } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [profiles, setProfiles] = useState<Record<string, ProfileLite>>({});
  const [draft, setDraft] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const { data, error: loadError } = await db.from("reader_questions").select("id,user_id,question,answer,status,created_at,answered_at").neq("status", "hidden").order("created_at", { ascending: false });
    if (loadError) { setError(loadError.message); return; }
    const rows = (data ?? []) as Question[];
    setQuestions(rows);
    const ids = [...new Set(rows.map(row => row.user_id))];
    if (ids.length) {
      const { data: people } = await db.from("profiles").select("id,username,display_name,avatar_path").in("id", ids);
      setProfiles(Object.fromEntries((people ?? []).map((person: ProfileLite) => [person.id, person])));
    }
  }, []);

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
    const { error: updateError } = await db.from("reader_questions").update({ answer: value, answered_by: user.id, status: "answered", answered_at: new Date().toISOString() }).eq("id", question.id);
    if (updateError) setError(updateError.message);
    else { setNotice("Answer published."); await load(); }
    setBusy(false);
  }

  return (
    <section className="min-h-[78vh] pt-36 pb-24 px-5">
      <div className="mx-auto max-w-5xl">
        <Link to="/group-chat" className="inline-flex items-center gap-2 font-tech text-[9px] uppercase tracking-widest text-steel hover:text-flame"><ArrowLeft size={13} /> Reader room</Link>
        <div className="mt-6 flex flex-wrap items-end justify-between gap-5">
          <div><p className="font-tech text-[9px] uppercase tracking-[0.35em] text-flame">The author's desk</p><h1 className="mt-3 font-display text-4xl md:text-6xl text-ivory">Reader Q&A.</h1><p className="mt-3 max-w-xl text-sm leading-relaxed text-ivory/60">Ask about the books, characters, worlds and stories. Questions and answers stay here for other readers.</p></div>
          <div className="flex items-center gap-2 rounded-full border border-flame/20 bg-flame/5 px-4 py-2 font-tech text-[9px] uppercase tracking-widest text-flame"><MessageSquareText size={14} /> Persistent questions</div>
        </div>

        <form onSubmit={ask} className="glass-dark mt-9 rounded-2xl border border-flame/20 p-5 md:p-7">
          <label className="block font-tech text-[9px] uppercase tracking-widest text-steel">Ask Yakira Springs</label>
          <textarea required maxLength={1000} rows={3} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Your question about a book, character or story…" className="mt-3 w-full resize-y rounded-xl border border-ivory/10 bg-secondary/70 px-4 py-4 text-sm text-ivory outline-none placeholder:text-steel/60 focus:border-flame/50" />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4"><p className="text-[11px] text-steel">Posting as @{profile?.username ?? "reader"}</p><button disabled={busy || !draft.trim()} className="inline-flex items-center gap-2 rounded-full border border-flame bg-flame/15 px-6 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory disabled:opacity-40"><Send size={13} /> Submit question</button></div>
        </form>

        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        {notice && <p role="status" className="mt-4 text-sm text-flame">{notice}</p>}

        <div className="mt-10 space-y-4">
          {questions.length === 0 ? <div className="rounded-2xl border border-ivory/10 px-6 py-16 text-center"><p className="font-display text-3xl text-ivory">The first question is yours.</p><p className="mt-2 text-sm text-steel">Ask something the whole reader community might want to know.</p></div> :
            questions.map(question => {
              const asker = profiles[question.user_id];
              return <article key={question.id} className="rounded-2xl border border-flame/15 bg-card/70 p-5 md:p-7">
                <div className="flex flex-wrap items-center justify-between gap-3"><p className="font-tech text-[9px] uppercase tracking-widest text-flame">@{asker?.username ?? "reader"}</p><time className="text-[10px] text-steel">{new Date(question.created_at).toLocaleDateString()}</time></div>
                <h2 className="mt-3 font-sans text-base md:text-lg leading-relaxed text-ivory">{question.question}</h2>
                {question.status === "answered" && question.answer && <div className="mt-5 rounded-xl border border-flame/20 bg-flame/[0.06] p-5"><div className="flex items-center gap-2 font-tech text-[9px] uppercase tracking-widest text-flame"><ShieldCheck size={13} /> Yakira Springs replied</div><p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ivory/85">{question.answer}</p></div>}
                {role === "author" && question.status !== "answered" && <div className="mt-5"><textarea rows={3} value={answers[question.id] ?? ""} onChange={e => setAnswers(current => ({ ...current, [question.id]: e.target.value }))} placeholder="Write the author's answer…" className="w-full rounded-xl border border-ivory/10 bg-secondary/70 px-4 py-3 text-sm text-ivory outline-none focus:border-flame/40" /><button onClick={() => void answer(question)} disabled={busy} className="mt-3 rounded-full border border-flame/40 px-5 py-2.5 font-tech text-[9px] uppercase tracking-widest text-flame hover:bg-flame/10 disabled:opacity-40">Publish answer</button></div>}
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
