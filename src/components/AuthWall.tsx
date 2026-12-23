import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LockKeyhole, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export function AuthWall({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const next = encodeURIComponent(pathname || "/group-chat");

  if (loading) {
    return <div className="min-h-[70vh] grid place-items-center text-brand font-tech text-xs tracking-[0.14em]">CHECKING YOUR PASS…</div>;
  }

  if (!user) {
    return (
      <section className="min-h-[75vh] px-6 pt-40 pb-24 grid place-items-center">
        <div className="panel w-full max-w-xl rounded-2xl border border-brand/25 p-8 md:p-12 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-brand/40 bg-brand/10 text-brand"><LockKeyhole size={22} /></span>
          <p className="mt-7 font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Members only</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl text-ink">Your place is waiting.</h1>
          <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-relaxed text-ink/65">Create a free reader account or sign in to join the conversation and meet the characters behind the stories.</p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <a href={`/auth?next=${next}`} className="inline-flex items-center justify-center gap-2 rounded-full border border-brand bg-brand px-7 py-3.5 font-tech text-[11px] uppercase tracking-[0.14em] text-white hover:bg-brand-deep transition-colors">Sign up / Sign in <Sparkles size={14} /></a>
            <Link to="/books" className="inline-flex items-center justify-center rounded-full border border-ink/20 px-7 py-3.5 font-tech text-[11px] uppercase tracking-[0.14em] text-ink/75 hover:border-brand hover:text-ink transition-colors">Explore books</Link>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
