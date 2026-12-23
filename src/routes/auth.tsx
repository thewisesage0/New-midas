import { useEffect, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Mail, LockKeyhole, UserRound, Chrome } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

type Mode = "signin" | "signup";

export function AuthPage() {
  const { user } = useAuth();
  const params = new URLSearchParams(window.location.search);
  const rawNext = params.get("next") || "/group-chat";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/group-chat";
  const [mode, setMode] = useState<Mode>("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [googleEnabled, setGoogleEnabled] = useState(false);

  // Only offer Google when Supabase has it switched on; otherwise the button leads to a raw error page.
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL as string;
    const apikey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
    fetch(`${url}/auth/v1/settings`, { headers: { apikey } })
      .then(response => response.json())
      .then(settings => setGoogleEnabled(settings?.external?.google === true))
      .catch(() => setGoogleEnabled(false));
  }, []);

  async function resetPassword() {
    setError(""); setMessage("");
    if (!email.trim()) { setError("Enter your email address first, then choose “Forgot password?”."); return; }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + "/reset-password" });
    if (resetError) setError(resetError.message);
    else setMessage("If there is an account for that email, a reset link is on its way.");
    setBusy(false);
  }

  if (user) {
    return <section className="min-h-[75vh] pt-40 px-6 grid place-items-center"><div className="panel max-w-lg p-10 rounded-2xl border border-brand/25 text-center"><h1 className="font-display text-4xl text-ink">You're signed in.</h1><p className="mt-3 text-sm text-ink/65">Your reader room is ready.</p><Link to="/group-chat" className="mt-7 inline-flex rounded-full border border-brand bg-brand px-7 py-3 font-tech text-xs tracking-widest text-white">Enter group chat →</Link></div></section>;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_");
        if (cleanUsername.length < 3) throw new Error("Choose a username with at least 3 letters or numbers.");
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: cleanUsername, display_name: displayName.trim() || cleanUsername },
            emailRedirectTo: window.location.origin + next,
          },
        });
        if (signUpError) throw signUpError;
        if (data.session) {
          window.location.assign(next);
          return;
        }
        setMessage("Your account is created. Check your email to confirm it, then return here to sign in.");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) throw signInError;
        window.location.assign(next);
        return;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    setBusy(true); setError(""); setMessage("");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin + next },
    });
    if (oauthError) { setError(oauthError.message); setBusy(false); }
  }

  return (
    <section className="min-h-[78vh] pt-36 pb-24 px-5 grid place-items-center">
      <div className="w-full max-w-xl">
        <Link to="/" className="inline-flex items-center gap-2 font-tech text-[11px] uppercase tracking-[0.14em] text-subtle hover:text-brand"><ArrowLeft size={13} /> Back to the website</Link>
        <div className="panel mt-6 rounded-2xl border border-brand/25 p-7 sm:p-10 shadow-deep">
          <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Yakira Springs · Reader access</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl text-ink">{mode === "signup" ? "Join the story." : "Welcome back."}</h1>
          <p className="mt-3 font-sans text-sm text-ink/60">{mode === "signup" ? "One account for the reader room, character conversations and Q&A." : "Sign in to return to your reader community."}</p>

          <div className="mt-7 grid grid-cols-2 rounded-full border border-ink/10 bg-secondary/70 p-1">
            <button type="button" onClick={() => { setMode("signup"); setError(""); setMessage(""); }} className={`rounded-full py-3 font-tech text-[11px] uppercase tracking-[0.14em] transition-colors ${mode === "signup" ? "bg-brand/20 text-ink border border-brand/40" : "text-subtle"}`}>Create account</button>
            <button type="button" onClick={() => { setMode("signin"); setError(""); setMessage(""); }} className={`rounded-full py-3 font-tech text-[11px] uppercase tracking-[0.14em] transition-colors ${mode === "signin" ? "bg-brand/20 text-ink border border-brand/40" : "text-subtle"}`}>Sign in</button>
          </div>

          {googleEnabled && <>
            <button type="button" onClick={googleSignIn} disabled={busy} className="mt-6 w-full flex items-center justify-center gap-3 rounded-full border border-ink/15 bg-ink/[0.04] px-5 py-3.5 font-sans text-sm text-ink hover:border-brand/60 transition-colors disabled:opacity-50"><Chrome size={17} /> Continue with Google</button>
            <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-ink/10" /><span className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">or with email</span><span className="h-px flex-1 bg-ink/10" /></div>
          </>}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {mode === "signup" && <>
              <label className="block"><span className="mb-2 block font-tech text-[11px] uppercase tracking-widest text-subtle">Username</span><span className="flex items-center gap-3 rounded-xl border border-ink/10 bg-secondary/70 px-4"><UserRound size={16} className="text-brand" /><input required minLength={3} maxLength={32} value={username} onChange={e => setUsername(e.target.value)} placeholder="your_reader_name" className="w-full bg-transparent py-3.5 text-sm text-ink outline-none placeholder:text-subtle/60" /></span></label>
              <label className="block"><span className="mb-2 block font-tech text-[11px] uppercase tracking-widest text-subtle">Display name</span><input value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="How readers will see you" className="w-full rounded-xl border border-ink/10 bg-secondary/70 px-4 py-3.5 text-sm text-ink outline-none placeholder:text-subtle/60 focus:border-brand/50" /></label>
            </>}
            <label className="block"><span className="mb-2 block font-tech text-[11px] uppercase tracking-widest text-subtle">Email address</span><span className="flex items-center gap-3 rounded-xl border border-ink/10 bg-secondary/70 px-4"><Mail size={16} className="text-brand" /><input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="w-full bg-transparent py-3.5 text-sm text-ink outline-none placeholder:text-subtle/60" /></span></label>
            <label className="block"><span className="mb-2 block font-tech text-[11px] uppercase tracking-widest text-subtle">Password</span><span className="flex items-center gap-3 rounded-xl border border-ink/10 bg-secondary/70 px-4"><LockKeyhole size={16} className="text-brand" /><input required minLength={6} type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" className="w-full bg-transparent py-3.5 text-sm text-ink outline-none placeholder:text-subtle/60" /></span></label>
            {mode === "signin" && <button type="button" onClick={() => void resetPassword()} disabled={busy} className="text-xs text-brand underline disabled:opacity-50">Forgot password?</button>}
            {error && <p role="alert" className="rounded-lg border border-red-600/20 bg-red-600/5 px-4 py-3 text-sm text-red-700">{error}</p>}
            {message && <p role="status" className="rounded-lg border border-brand/25 bg-brand/10 px-4 py-3 text-sm text-ink/80">{message}</p>}
            <button disabled={busy} className="w-full rounded-full border border-brand bg-brand px-6 py-4 font-tech text-[11px] uppercase tracking-[0.14em] text-white hover:bg-brand-deep disabled:opacity-50">{busy ? "Please wait…" : mode === "signup" ? "Create my account →" : "Sign in →"}</button>
          </form>
          <p className="mt-6 text-center font-sans text-[11px] leading-relaxed text-subtle">By continuing, you agree to keep the reader room welcoming and mark story spoilers clearly.</p>
        </div>
      </div>
    </section>
  );
}
