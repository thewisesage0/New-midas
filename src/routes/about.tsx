import portrait from "@/assets/author-portrait.jpg";
import { SectionHeading } from "@/components/SectionHeading";
import { ABOUT_PILLARS, BRAND } from "@/data/site";
import { useBooks } from "@/lib/books";

export function AboutPage() {
  const { data: books } = useBooks();
  return (
    <section className="relative pt-40 pb-32 px-6 overflow-hidden">

      <div className="relative mx-auto max-w-7xl grid gap-16 lg:grid-cols-[1fr_1.2fr] items-center">
        <div className="relative">
          <div className="relative aspect-[4/5] overflow-hidden rounded-lg border border-brand/30">
            <img src={portrait} alt="Yakira Springs" loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </div>
          <div className="absolute -bottom-6 -right-6 panel rounded-lg px-5 py-3 border border-brand/30">
            <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">Est. MMXXV</p>
            <p className="font-display text-xl text-ink">Yakira Springs</p>
          </div>
        </div>

        <div>
          <SectionHeading as="h1" eyebrow="Story is the only true light" title="About Yakira Springs." />

          <div className="mt-10 space-y-6 font-sans text-base text-ink/80 leading-relaxed">
            <p>
              <span className="text-brand font-semibold">Yakira Springs</span> writes romance and paranormal
              fiction shaped by high emotional stakes, dangerous loyalties, and characters forced to choose
              who they become.
            </p>
            <p>
              Her current library includes MM hockey romance, hockey and werewolf romance, and a werewolf
              marriage drama. From a revenge-driven reunion at the rink to a med-school heroine caught in
              a hidden world of wolves, every story opens a different door.
            </p>
            <p>
              Explore the novels, discover the characters, and find your next <span className="font-luxury italic text-ink">all-consuming story</span>.
            </p>
          </div>

          {books && books.length > 0 && (
            <div className="mt-12 flex justify-center border-t border-border pt-8 text-center">
              <div>
                <p className="font-display text-4xl text-brand">{books.length}</p>
                <p className="mt-2 font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">Published {books.length === 1 ? "novel" : "novels"}</p>
              </div>
            </div>
          )}

          <div className="mt-12 flex flex-wrap gap-3">
            <a href={BRAND.goodnovel} target="_blank" rel="noreferrer" className="rounded-full border border-brand/40 bg-brand/10 px-5 py-3 font-tech text-[11px] uppercase tracking-widest text-ink hover:bg-brand/20">Read on GoodNovel ↗</a>
            <a href={BRAND.facebookPage} target="_blank" rel="noreferrer" className="rounded-full border border-ink/15 px-5 py-3 font-tech text-[11px] uppercase tracking-widest text-ink/80 hover:border-brand">Facebook Page ↗</a>
            <a href={BRAND.facebookPersonal} target="_blank" rel="noreferrer" className="rounded-full border border-ink/15 px-5 py-3 font-tech text-[11px] uppercase tracking-widest text-ink/80 hover:border-brand">Personal Profile ↗</a>
            <a href={`mailto:${BRAND.email}`} className="rounded-full border border-ink/15 px-5 py-3 font-tech text-[11px] uppercase tracking-widest text-ink/80 hover:border-brand">Email Yakira ↗</a>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 gap-4">
            {ABOUT_PILLARS.map((c) => (
              <div key={c.title} className="panel rounded-lg p-5 border border-brand/15 hover:border-brand/40 transition-colors">
                <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">{c.title}</p>
                <p className="mt-2 font-sans text-sm text-ink/80">{c.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
