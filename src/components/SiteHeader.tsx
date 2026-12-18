import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";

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
    <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "py-3" : "py-5"}`}>
      <div className="mx-auto max-w-7xl px-4">
        <div className={`flex items-center justify-between rounded-full px-5 md:px-7 py-3 transition-all duration-500 ${
          scrolled ? "glass-dark border border-flame/20 shadow-[0_8px_40px_-12px_rgba(63,135,248,0.25)]" : "border border-transparent"
        }`}>
          <Link to="/" className="group flex items-center gap-3" onClick={() => setOpen(false)}>
            <span className="relative grid h-9 w-9 place-items-center border border-flame/40 bg-flame/5 rounded-full">
              <span className="font-tech text-[9px] font-bold text-flame tracking-wider">YS</span>
              <span className="absolute inset-0 rounded-full animate-flame-pulse bg-flame/10" />
            </span>
            <span className="font-display text-base md:text-lg tracking-[0.25em] text-ivory whitespace-nowrap">
              YAKIRA <span className="text-flame">SPRINGS</span>
            </span>
          </Link>

          <nav className="hidden xl:flex items-center gap-0.5">
            {nav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="nav-link group relative px-3 py-2 font-tech text-[9px] uppercase tracking-[0.2em] text-steel transition-colors hover:text-ivory"
                activeProps={{ className: "nav-link group relative px-3 py-2 font-tech text-[9px] uppercase tracking-[0.2em] text-flame text-glow-flame" }}
                activeOptions={{ exact: item.to === "/" }}
              >
                <span>{item.label}</span>
                <span className="pointer-events-none absolute left-3 right-3 -bottom-0.5 h-px scale-x-0 origin-left bg-flame transition-transform duration-300 group-hover:scale-x-100 group-hover:shadow-[0_0_10px_var(--flame)]" />
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {user ? <>
              {role === "author" && <Link to="/console" className="rounded-full border border-flame/50 bg-flame/10 px-4 py-2 font-tech text-[9px] uppercase tracking-widest text-flame hover:bg-flame/20">Console</Link>}
              <Link to="/profile" title="Edit profile" className="flex items-center gap-2 rounded-full border border-ivory/15 px-3 py-1.5 hover:border-flame/50">
                <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-flame/15 text-[10px] text-ivory">{avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : (profile?.display_name || "R").slice(0,1).toUpperCase()}</span>
                <span className="max-w-24 truncate font-tech text-[9px] uppercase tracking-widest text-ivory/80">{profile?.username || "Account"}</span>
              </Link>
            </> : <Link to="/auth" className="rounded-full border border-flame/60 bg-flame/10 px-5 py-2.5 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/20 transition-all">Sign in / Join →</Link>}
          </div>

          <button onClick={() => setOpen(!open)} className="xl:hidden font-tech text-xs text-ivory px-3 py-1 border border-flame/40 rounded-full" aria-label="Toggle menu" aria-expanded={open}>
            {open ? "CLOSE" : "MENU"}
          </button>
        </div>
      </div>

      {open && (
        <nav className="xl:hidden glass-dark mt-3 mx-4 rounded-2xl px-6 py-6 flex flex-col gap-4 border border-flame/20">
          {nav.map((item) => (
            <Link key={item.to} to={item.to} onClick={() => setOpen(false)} className="font-tech text-xs uppercase tracking-widest text-steel hover:text-flame transition-colors" activeProps={{ className: "font-tech text-xs uppercase tracking-widest text-flame" }} activeOptions={{ exact: item.to === "/" }}>
              {item.label}
            </Link>
          ))}
          <div className="border-t border-ivory/10 pt-4">
            {user ? <>
              <Link to="/profile" onClick={() => setOpen(false)} className="block py-2 font-tech text-xs uppercase tracking-widest text-ivory">My profile · @{profile?.username ?? "reader"}</Link>
              {role === "author" && <Link to="/console" onClick={() => setOpen(false)} className="block py-2 font-tech text-xs uppercase tracking-widest text-flame">Author console →</Link>}
              <button onClick={() => void leaveAccount()} className="py-2 font-tech text-xs uppercase tracking-widest text-steel hover:text-ivory">Sign out</button>
            </> : <Link to="/auth" onClick={() => setOpen(false)} className="font-tech text-xs uppercase tracking-widest text-flame">Sign in / Create account →</Link>}
          </div>
        </nav>
      )}
    </header>
  );
}
