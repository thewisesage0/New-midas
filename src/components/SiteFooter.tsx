import { Link } from "@tanstack/react-router";
import { BRAND } from "@/data/site";

const links = [
  { l: "Home", to: "/" },
  { l: "Books", to: "/books" },
  { l: "Characters", to: "/characters" },
  { l: "Group Chat", to: "/group-chat" },
  { l: "Reviews", to: "/reviews" },
  { l: "About", to: "/about" },
] as const;

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t border-brand/20 bg-gradient-to-b from-background to-paper">
      <div className="relative mx-auto max-w-7xl px-6 py-20">
        <div className="grid gap-12 md:grid-cols-3">
          <div>
            <h3 className="font-display text-3xl text-ink">YAKIRA<br /><span className="text-brand">SPRINGS</span></h3>
            <p className="mt-4 font-tech text-[11px] uppercase text-brand tracking-[0.14em]">{BRAND.tagline}</p>
            <p className="mt-6 max-w-sm font-luxury text-sm italic text-subtle leading-relaxed">"Dark romance. Unforgettable worlds. Stories that stay with you."</p>
          </div>
          <div>
            <p className="font-tech text-[11px] uppercase text-brand mb-5 tracking-[0.14em]">Navigate</p>
            <ul className="grid grid-cols-2 gap-3">
              {links.map((l) => <li key={l.l}><Link to={l.to} className="font-display text-base text-ink/80 hover:text-brand transition-colors">{l.l}</Link></li>)}
              <li><a href="/questions" className="font-display text-base text-ink/80 hover:text-brand transition-colors">Reader Q&amp;A</a></li>
            </ul>
          </div>
          <div>
            <p className="font-tech text-[11px] uppercase text-brand mb-5 tracking-[0.14em]">Connect</p>
            <ul className="space-y-3 font-sans text-sm text-ink/80">
              <li><a href={`mailto:${BRAND.email}`} className="hover:text-brand transition-colors">{BRAND.email}</a></li>
              <li><a href={BRAND.facebookPage} target="_blank" rel="noreferrer" className="hover:text-brand transition-colors">Facebook — Yakira Springs Page ↗</a></li>
              <li><a href={BRAND.facebookPersonal} target="_blank" rel="noreferrer" className="hover:text-brand transition-colors">Facebook — Personal Profile ↗</a></li>
              <li><a href={BRAND.goodnovel} target="_blank" rel="noreferrer" className="hover:text-brand transition-colors">GoodNovel — Author Profile ↗</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-20 border-t border-border/40 pt-8 flex flex-col items-center gap-3">
          <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">© {new Date().getFullYear()} Yakira Springs. All rights reserved.</p>
          <span className="font-luxury text-xs italic text-subtle tracking-wider">{BRAND.credit}</span>
          <span className="text-center text-xs text-subtle">Want a website and reader community like this for your stories? DM Zenthros.</span>
        </div>
      </div>
    </footer>
  );
}
