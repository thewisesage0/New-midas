import portrait from "@/assets/author-portrait.jpg";
import { SectionHeading } from "@/components/SectionHeading";
import { EmberField } from "@/components/EmberField";
import { ABOUT_PILLARS, BRAND } from "@/data/site";
import { useBooks } from "@/lib/books";

export function AboutPage() {
  const { data: books } = useBooks();
  return (
    <section className="relative pt-40 pb-32 px-6 overflow-hidden">
      <EmberField count={25} />
      <div className="absolute -top-20 right-0 h-[60vh] w-[60vw] gradient-radial-ember opacity-30 blur-3xl" />

      <div className="relative mx-auto max-w-7xl grid gap-16 lg:grid-cols-[1fr_1.2fr] items-center">
        <div className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-flame/30 glow-flame">
            <img src={portrait} alt="Yakira Springs" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-transparent" />
          </div>
          <div className="absolute -bottom-6 -right-6 glass-dark rounded-lg px-5 py-3 border border-flame/30">
            <p className="font-tech text-[10px] uppercase tracking-[0.4em] text-flame">Est. MMXXV</p>
            <p className="font-display text-xl tracking-wider text-ivory">Yakira Springs</p>
          </div>
        </div>

        <div>
          <SectionHeading eyebrow="// The Mansion" title="Story is the only true light." />

          <div className="mt-10 space-y-6 font-sans text-base text-ivory/80 leading-relaxed">
            <p>
              <span className="text-flame font-semibold">Yakira Springs</span> writes romance and paranormal
              fiction shaped by high emotional stakes, dangerous loyalties, and characters forced to choose
              who they become.
            </p>
            <p>
              Her current library includes MM hockey romance, hockey and werewolf romance, and a werewolf
              marriage drama. From a revenge-driven reunion at the rink to a med-school heroine caught in
              a hidden world of wolves, every story opens a different door.
            </p>
            <p>
              Explore the novels, discover the characters, and find your next <span className="font-luxury italic text-ivory">all-consuming story</span>.
            </p>
          </div>

          {books && books.length > 0 && (
            <div className="mt-12 flex justify-center border-t border-border pt-8 text-center">
              <div>
                <p className="font-display text-4xl text-flame text-glow-flame">{books.length}</p>
                <p className="mt-2 font-tech text-[10px] uppercase tracking-[0.3em] text-steel">Published {books.length === 1 ? "novel" : "novels"}</p>
              </div>
            </div>
          )}

          <div className="mt-12 flex flex-wrap gap-3">
            <a href={BRAND.goodnovel} target="_blank" rel="noreferrer" className="rounded-full border border-flame/40 bg-flame/10 px-5 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/20">Read on GoodNovel ↗</a>
            <a href={BRAND.facebookPage} target="_blank" rel="noreferrer" className="rounded-full border border-ivory/15 px-5 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory/80 hover:border-flame">Facebook Page ↗</a>
            <a href={BRAND.facebookPersonal} target="_blank" rel="noreferrer" className="rounded-full border border-ivory/15 px-5 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory/80 hover:border-flame">Personal Profile ↗</a>
            <a href={`mailto:${BRAND.email}`} className="rounded-full border border-ivory/15 px-5 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory/80 hover:border-flame">Email Yakira ↗</a>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 gap-4">
            {ABOUT_PILLARS.map((c) => (
              <div key={c.title} className="glass-dark rounded-lg p-5 border border-flame/15 hover:border-flame/40 transition-colors">
                <p className="font-tech text-[10px] uppercase tracking-[0.4em] text-flame">{c.title}</p>
                <p className="mt-2 font-sans text-sm text-ivory/80">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
