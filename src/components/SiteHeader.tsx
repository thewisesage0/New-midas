import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useOpenQuestions } from "@/lib/open-questions";

const nav = [
  { to: "/", label: "Home" },
  { to: "/books", label: "Books" },
  { to: "/characters", label: "Characters" },
  { to: "/group-chat", label: "Group Chat" },
  { to: "/questions", label: "Q&A" },
  { to: "/reviews", label: "Reviews" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { user, profile, role, signOut } = useAuth();
  const openQuestions = useOpenQuestions(role === "author");
  const badge = openQuestions > 0 && <span aria-label={`${openQuestions} unanswered questions`} className="ml-1.5 inline-grid h-5 min-w-5 place-items-center rounded-full bg-red-600 px-1 text-[11px] font-bold leading-none text-white">{openQuestions > 9 ? "9+" : openQuestions}</span>;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function leaveAccount() {
    await signOut();
    setOpen(false);
    window.location.assign("/");
  }

  const avatarUrl = profile?.avatar_path
    ? (import.meta.env.VITE_SUPABASE_URL as string) + "/storage/v1/object/public/reader-avatars/" + profile.avatar_path
    : "";

  return (
    <header className={`fixed top-0 left-0 right-0 z-50 py-3 transition-all duration-500 ${scrolled ? "ys-header-scrolled" : ""}`}>
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="ys-nav-shell flex items-center justify-between rounded-full px-5 md:px-7 py-3">
          <Link to="/" className="group flex items-center gap-3 shrink-0" onClick={() => setOpen(false)}>
            <span className="relative grid h-9 w-9 place-items-center border border-blue-200 bg-blue-50 rounded-full">
              <span className="font-serif text-sm font-semibold italic text-blue-700 tracking-wider">Y</span>
            </span>
            <span className="font-semibold text-[13px] md:text-sm tracking-[0.16em] text-slate-900 whitespace-nowrap">
              YAKIRA <span className="text-blue-600">SPRINGS</span>
            </span>
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="relative px-3 py-2 text-[11px] font-semibold tracking-wide text-slate-600 transition-colors hover:text-blue-700"
                activeProps={{ className: "relative px-3 py-2 text-[11px] font-semibold tracking-wide text-blue-700" }}
                activeOptions={{ exact: item.to === "/" }}
              >
                <span>{item.label}</span>
                <span className="pointer-events-none absolute left-3 right-3 -bottom-0.5 h-px scale-x-0 origin-left bg-blue-600 transition-transform duration-300" />
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2 shrink-0">
            {user ? <>
              {role === "author" && <Link to="/console" className="rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-[11px] font-semibold tracking-widest text-blue-700 hover:bg-blue-100">Console{badge}</Link>}
              <Link to="/profile" title="Edit profile" className="flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1.5 hover:border-blue-300">
                <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-blue-50 text-[11px] text-slate-800">{avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : (profile?.display_name || "R").slice(0,1).toUpperCase()}</span>
                <span className="max-w-24 truncate text-[11px] font-semibold tracking-wide text-slate-700">{profile?.username || "Account"}</span>
              </Link>
              <button onClick={() => void leaveAccount()} className="whitespace-nowrap rounded-full border border-slate-200 px-3 py-2 text-[11px] font-semibold tracking-wide text-slate-600 hover:border-blue-300 hover:text-blue-700">Sign out</button>
            </> : <Link to="/auth" className="rounded-full border border-blue-600 bg-blue-600 px-5 py-2.5 text-[11px] font-semibold tracking-wide text-white shadow-[0_5px_16px_rgba(10,92,255,0.18)] hover:bg-blue-700 transition-all">Sign in / Join <span aria-hidden="true">↗</span></Link>}
          </div>

          <button onClick={() => setOpen(!open)} className="xl:hidden rounded-full border border-blue-200 bg-white/80 px-4 py-2 text-[11px] font-semibold tracking-widest text-blue-700" aria-label="Toggle menu" aria-expanded={open}>
            {open ? "CLOSE" : <>MENU{badge}</>}
          </button>
        </div>
      </div>

      {open && (
        <nav className="max-h-[calc(100dvh-6.5rem)] overflow-y-auto xl:hidden mt-3 mx-4 rounded-2xl border border-blue-100 bg-white/95 px-6 py-6 shadow-xl backdrop-blur-xl flex flex-col gap-4">
          {nav.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="text-sm font-semibold text-slate-600 hover:text-blue-700 transition-colors" activeProps={{ className: "text-sm font-semibold text-blue-700" }} activeOptions={{ exact: item.to === "/" }}>
              {item.label}{item.to === "/questions" && badge}
            </Link>
          ))}
          <div className="border-t border-slate-100 pt-4">
            {user ? <>
              <Link to="/profile" onClick={() => setOpen(false)} className="block py-2 text-xs font-semibold text-slate-700">My profile · @{profile?.username ?? "reader"}</Link>
              {role === "author" && <Link to="/console" onClick={() => setOpen(false)} className="block py-2 text-xs font-semibold text-blue-700">Author console →{badge}</Link>}
              <button onClick={() => void leaveAccount()} className="py-2 text-xs font-semibold text-slate-500 hover:text-slate-900">Sign out</button>
            </> : <Link to="/auth" onClick={() => setOpen(false)} className="text-xs font-semibold text-blue-700">Sign in / Create account →</Link>}
          </div>
        </nav>
      )}
    </header>
  );
}
