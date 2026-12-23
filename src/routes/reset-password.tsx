import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    if (password !== confirm) { setError("The two passwords don’t match."); return; }
    setBusy(true); setError("");
    const { error: updateError } = await supabase.auth.updateUser({ password });
    if (updateError) setError(updateError.message);
    else setDone(true);
    setBusy(false);
  }

  const field = "mt-2 w-full rounded-xl border border-ink/10 bg-secondary/70 px-4 py-3.5 text-sm text-ink outline-none focus:border-brand/50";

  return (
    <section className="grid min-h-[78vh] place-items-center px-5 pb-24 pt-36">
      <div className="panel w-full max-w-md rounded-2xl border border-brand/25 p-8">
        <h1 className="font-display text-4xl text-ink">{done ? "Password changed." : "Choose a new password."}</h1>
        {done ? <Link to="/group-chat" className="mt-6 inline-block text-brand underline">Go to the reader room</Link>
          : loading ? <p role="status" className="mt-4 text-sm text-subtle">Checking your link…</p>
          : !user ? <p className="mt-4 text-sm text-subtle">This reset link is invalid or has expired. <Link to="/auth" className="text-brand underline">Request a new one</Link> from the sign-in form.</p>
          : <form onSubmit={save} className="mt-6 space-y-4">
              <label className="block text-sm text-subtle">New password<input required type="password" minLength={6} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className={field} /></label>
              <label className="block text-sm text-subtle">Repeat new password<input required type="password" minLength={6} autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className={field} /></label>
              {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
              <button disabled={busy} className="w-full rounded-full bg-brand px-6 py-4 text-xs font-semibold text-white hover:bg-brand-deep disabled:opacity-50">{busy ? "Saving…" : "Save new password"}</button>
            </form>}
      </div>
    </section>
  );
}
