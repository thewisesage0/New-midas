import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LockKeyhole, Sparkles } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export function AuthWall({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const next = encodeURIComponent(pathname || "/group-chat");

  if (loading) {
    return <div className="min-h-[70vh] grid place-items-center text-flame font-tech text-xs tracking-[0.3em]">CHECKING YOUR PASS…</div>;
  }

  if (!user) {
    return (
      <section className="min-h-[75vh] px-6 pt-40 pb-24 grid place-items-center">
        <div className="glass-dark w-full max-w-xl rounded-2xl border border-flame/25 p-8 md:p-12 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-flame/40 bg-flame/10 text-flame"><LockKeyhole size={22} /></span>
          <p className="mt-7 font-tech text-[10px] uppercase tracking-[0.35em] text-flame">Members only</p>
          <h1 className="mt-3 font-display text-4xl md:text-5xl tracking-wider text-ivory">Your place is waiting.</h1>
          <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-relaxed text-ivory/65">Create a free reader account or sign in to join the conversation and meet the characters behind the stories.</p>
          <div className="mt-8 flex flex-col sm:flex-row justify-center gap-3">
            <Link to="/auth" search={{ next: pathname || "/group-chat" }} className="inline-flex items-center justify-center gap-2 rounded-full border border-flame bg-flame/15 px-7 py-3.5 font-tech text-[10px] uppercase tracking-[0.2em] text-ivory hover:bg-flame/25 transition-colors">Sign up / Sign in <Sparkles size={14} /></Link>
            <Link to="/books" className="inline-flex items-center justify-center rounded-full border border-ivory/20 px-7 py-3.5 font-tech text-[10px] uppercase tracking-[0.2em] text-ivory/75 hover:border-flame hover:text-ivory transition-colors">Explore books</Link>
          </div>
        </div>
      </section>
    );
  }

  return <>{children}</>;
}
