import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SectionHeading } from "@/components/SectionHeading";
import { YakiraHero } from "@/components/YakiraHero";
import { reviews } from "@/data/site";
import { useBooks } from "@/lib/books";
import { BookCover } from "@/components/BookCover";

export function HomePage() {
  const { data: books = [], isPending, isError } = useBooks();
  const featured = useMemo(() => {
    const picked = books.filter((b) => b.featured);
    return picked.length ? picked : books;
  }, [books]);
  const [active, setActive] = useState(0);
  const [isHeroBookOpen, setIsHeroBookOpen] = useState(false);
  useEffect(() => {
    if (!featured.length || isHeroBookOpen) return;
    const id = setInterval(() => setActive((a) => (a + 1) % featured.length), 5500);
    return () => clearInterval(id);
  }, [featured.length, isHeroBookOpen]);

  return (
    <>
      {(isPending || isError) && (
        <section className="grid min-h-[80vh] place-items-center px-6 pt-32 text-center">
          <p role={isError ? "alert" : "status"} className="font-luxury italic text-subtle">{isError ? "The library could not be loaded. Please refresh the page." : "Opening the library…"}</p>
        </section>
      )}
      <YakiraHero books={featured} active={active} onChange={setActive} onOpenChange={setIsHeroBookOpen} />

      {/* MARQUEE */}
      <section className="border-y border-brand/15 bg-paper py-6 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center gap-16 px-8">
              {["MM Hockey Romance", "Hockey & Werewolf Romance", "Fated Mates", "Alpha Romance", "Werewolf Romance", "Yakira Springs"].map((t) => (
                <span key={t} className="font-display text-2xl text-ink/60 flex items-center gap-16">
                  {t}
                  <span className="h-1 w-1 rounded-full bg-brand" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>


      {/* FEATURED BOOKS */}
      <section className="relative py-32 px-6 overflow-hidden">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading eyebrow="Featured Books" title="Stories to fall into." subtitle="Meet the stories currently featured by Yakira Springs." />
            <Link to="/books" className="inline-flex items-center py-2 font-tech text-xs uppercase tracking-widest text-brand">View All Books →</Link>
          </div>

          <div className="relative mt-16">
            <div className="relative h-[640px] md:h-[560px]">
              {featured.map((b, i) => {
                const isActive = i === active;
                const offset = i - active;
                return (
                  <article key={b.id} className="absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                    style={{ opacity: isActive ? 1 : 0, transform: `translateX(${offset * 60}px) scale(${isActive ? 1 : 0.95})`, filter: isActive ? "blur(0)" : "blur(8px)", pointerEvents: isActive ? "auto" : "none", zIndex: isActive ? 10 : 1 }}>
                    <div className="panel relative grid md:grid-cols-[1fr_1.4fr] gap-10 p-8 md:p-12 border border-brand/20 rounded-2xl overflow-hidden">
                      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-brand/30">
                        <BookCover src={b.cover} title={b.title} eager={isActive} />
                      </div>
                      <div className="relative flex flex-col justify-center">
                        <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">{b.genre}</p>
                        <h3 className="mt-3 font-display text-4xl md:text-6xl text-ink leading-[0.9]">{b.title}</h3>
                        <p className="mt-6 font-luxury italic text-base md:text-lg text-ink/80 leading-relaxed max-w-xl">{b.blurb}</p>
                        <div className="mt-6 flex flex-wrap gap-2">
                          {(b.tropes.length ? b.tropes : b.tags).slice(0, 4).map((t) => (<span key={t} className="font-tech text-[11px] uppercase tracking-widest text-ink/70 border border-brand/20 rounded-full px-3 py-1">{t}</span>))}
                        </div>
                        <div className="mt-8">
                          <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle mb-3">Read on</p>
                          <div className="flex flex-wrap gap-2">
                            {b.links.map((p) => (
                              <a key={p.url} href={p.url} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-2 rounded-full border border-ink/15 bg-ink/5 px-4 py-1.5 font-tech text-[11px] uppercase tracking-widest text-ink hover:border-brand hover:bg-brand/10 hover:text-brand transition-all">
                                {p.platform} <span className="opacity-50 group-hover:opacity-100">↗</span>
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="mt-8 flex items-center justify-center gap-3">
              {featured.map((_, i) => (
                <button key={i} onClick={() => setActive(i)} aria-label={`Slide ${i + 1}`}
                  className={`relative h-1.5 rounded-full transition-all before:absolute before:inset-x-0 before:-inset-y-4 ${i === active ? "w-12 bg-brand" : "w-6 bg-ink/20 hover:bg-ink/40"}`} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="relative py-32 px-6 border-y border-brand/10 bg-gradient-to-b from-background via-paper to-background overflow-hidden">
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand mb-8">Manifesto</p>
          <blockquote className="font-luxury italic text-3xl md:text-5xl text-ink leading-[1.2]">
            "We don't write stories. We forge cinematic relics for worlds that refuse to be quiet."
          </blockquote>
          <p className="mt-8 font-tech text-xs tracking-[0.14em] text-subtle">— YAKIRA SPRINGS</p>
        </div>
      </section>

      {/* REVIEWS PREVIEW */}
      <section className="relative py-32 px-6 bg-paper/50 overflow-hidden">
        <div className="mx-auto max-w-7xl">
          <SectionHeading eyebrow="Stories from the library" title="Whispered in the dark." subtitle="A few impressions from the worlds inside Yakira Springs' books." align="center" />
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((r, i) => (
              <div key={i} className="panel p-8 rounded-xl border border-brand/10 hover:border-brand/40 hover:-translate-y-1 transition-all">
                <p className="mt-5 font-luxury italic text-ink/90 leading-relaxed">"{r.text}"</p>
                <div className="mt-6 pt-6 border-t border-border/50">
                  <p className="font-display text-ink">{r.name}</p>
                  <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand mt-1">{r.ref}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link to="/reviews" className="inline-flex items-center py-2 font-tech text-xs uppercase tracking-widest text-brand">All reviews →</Link>
          </div>
        </div>
      </section>

    </>
  );
}
