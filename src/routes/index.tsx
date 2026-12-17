import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import heroImg from "@/assets/hero-mansion.jpg";
import { EmberField } from "@/components/EmberField";
import { SectionHeading } from "@/components/SectionHeading";
import { books, reviews, BRAND } from "@/data/site";

export function HomePage() {
  const featured = books.filter((b) => b.featured);
  const [active, setActive] = useState(0);
  const [mouse, setMouse] = useState({ x: 50, y: 50 });
  useEffect(() => {
    if (!featured.length) return;
    const id = setInterval(() => setActive((a) => (a + 1) % featured.length), 5500);
    return () => clearInterval(id);
  }, [featured.length]);

  return (
    <>
      {/* HERO */}
      <section
        className="relative grain min-h-screen overflow-hidden flex items-center justify-center"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setMouse({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
      >
        <div className="absolute inset-0">
          <img src={heroImg} alt="" className="h-full w-full object-cover animate-slow-zoom opacity-90" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/30 via-background/40 to-background" />
          <div
            className="absolute inset-0 transition-[background] duration-300"
            style={{ background: `radial-gradient(600px circle at ${mouse.x}% ${mouse.y}%, color-mix(in srgb, var(--flame) 25%, transparent), transparent 60%)` }}
          />
        </div>
        <EmberField count={50} />

        <div className="relative z-10 mx-auto max-w-6xl px-6 text-center">
          <div className="flex items-center justify-center gap-3 mb-8">
            <span className="h-px w-12 bg-flame animate-flicker" />
            <p className="font-tech text-[10px] uppercase tracking-[0.5em] text-flame">Welcome to the universe // MMXXV</p>
            <span className="h-px w-12 bg-flame animate-flicker" />
          </div>

          <h1 className="font-display leading-[0.82] tracking-tight text-ivory text-glow-flame">
            <span className="block text-[9vw] md:text-[5.5rem] opacity-90">YAKIRA</span>
            <span className="block text-[18vw] md:text-[13rem] text-flame text-glow-flame mt-2">SPRINGS</span>
          </h1>

          <p className="mt-8 font-luxury italic text-lg md:text-2xl text-steel tracking-wider">A Cinematic Storytelling Mansion</p>
          <p className="mx-auto mt-6 max-w-xl font-sans text-sm md:text-base text-ivory/70 leading-relaxed">
            Dark romance, werewolf fantasy, fated mates, revenge, and contemporary romance. Step into the worlds behind five Yakira Springs novels.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5">
            <Link to="/books" className="magnetic-glow group inline-flex items-center gap-3 rounded-full border border-flame bg-flame/15 px-9 py-4 font-tech text-xs uppercase tracking-[0.3em] text-ivory glow-flame-sm">
              Enter the Library <span className="text-flame transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <a href={BRAND.whatsapp} target="_blank" rel="noreferrer" className="magnetic-glow inline-flex items-center gap-3 rounded-full border border-ivory/20 px-9 py-4 font-tech text-xs uppercase tracking-[0.3em] text-ivory/90 hover:border-ivory/60">Reader Enquiries ↗</a>
          </div>
        </div>

        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-3">
          <p className="font-tech text-[9px] uppercase tracking-[0.4em] text-steel">Scroll</p>
          <div className="h-12 w-px bg-gradient-to-b from-flame to-transparent" />
        </div>
      </section>

      {/* MARQUEE */}
      <section className="border-y border-flame/15 bg-obsidian py-6 overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="flex items-center gap-16 px-8">
              {["Dark Fantasy", "Cinematic Romance", "Cyber Noir", "Mafia", "Werewolf Sagas", "Editorial Cover Design", "Yakira Springs"].map((t) => (
                <span key={t} className="font-display text-2xl tracking-[0.3em] text-ivory/60 flex items-center gap-16">
                  {t}
                  <span className="h-1 w-1 rounded-full bg-flame" />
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
            <SectionHeading eyebrow="// Featured From The Vault" title="Three stories. One universe." subtitle="Cinematic novels currently lit and burning across reader platforms." />
            <Link to="/books" className="font-tech text-xs uppercase tracking-widest text-flame hover:text-glow-flame">View All Books →</Link>
          </div>

          <div className="relative mt-16">
            <div className="relative h-[640px] md:h-[560px]">
              {featured.map((b, i) => {
                const isActive = i === active;
                const offset = i - active;
                return (
                  <article key={b.title} className="absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                    style={{ opacity: isActive ? 1 : 0, transform: `translateX(${offset * 60}px) scale(${isActive ? 1 : 0.95})`, filter: isActive ? "blur(0)" : "blur(8px)", pointerEvents: isActive ? "auto" : "none", zIndex: isActive ? 10 : 1 }}>
                    <div className="glass-dark relative grid md:grid-cols-[1fr_1.4fr] gap-10 p-8 md:p-12 border border-flame/20 rounded-2xl overflow-hidden">
                      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-flame/30 glow-flame">
                        <img src={b.cover} alt={b.title} className="h-full w-full object-cover" />
                        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/80 via-transparent to-transparent" />
                      </div>
                      <div className="relative flex flex-col justify-center">
                        <p className="font-tech text-[10px] uppercase tracking-[0.4em] text-flame">{b.genre}</p>
                        <h3 className="mt-3 font-display text-4xl md:text-6xl text-ivory tracking-wider leading-[0.9]">{b.title}</h3>
                        <div className="mt-4 flex items-center gap-3 text-flame text-glow-flame">
                          {Array.from({ length: 5 }).map((_, idx) => (<span key={idx} className={idx < Math.round(b.rating) ? "" : "text-steel/30"}>★</span>))}
                          <span className="font-tech text-[10px] text-steel">{b.rating} • {b.reviews.toLocaleString()} reviews</span>
                        </div>
                        <p className="mt-6 font-luxury italic text-base md:text-lg text-ivory/80 leading-relaxed max-w-xl">"{b.blurb}"</p>
                        <div className="mt-6 flex flex-wrap gap-2">
                          {b.tropes.slice(0, 4).map((t) => (<span key={t} className="font-tech text-[9px] uppercase tracking-widest text-ivory/70 border border-flame/20 rounded-full px-3 py-1">{t}</span>))}
                        </div>
                        <div className="mt-8">
                          <p className="font-tech text-[9px] uppercase tracking-[0.4em] text-steel mb-3">Read on</p>
                          <div className="flex flex-wrap gap-2">
                            {b.platforms.map((p) => (
                              <a key={p.name} href={p.url} target="_blank" rel="noreferrer" className="group inline-flex items-center gap-2 rounded-full border border-ivory/15 bg-ivory/5 px-4 py-1.5 font-tech text-[10px] uppercase tracking-widest text-ivory hover:border-flame hover:bg-flame/10 hover:text-flame transition-all">
                                {p.name} <span className="opacity-50 group-hover:opacity-100">↗</span>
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
                  className={`h-1.5 rounded-full transition-all ${i === active ? "w-12 bg-flame glow-flame-sm" : "w-6 bg-ivory/20 hover:bg-ivory/40"}`} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MANIFESTO */}
      <section className="relative py-32 px-6 border-y border-flame/10 bg-gradient-to-b from-background via-obsidian to-background overflow-hidden">
        <EmberField count={20} />
        <div className="relative mx-auto max-w-4xl text-center">
          <p className="font-tech text-[10px] uppercase tracking-[0.5em] text-flame mb-8">// Manifesto</p>
          <blockquote className="font-luxury italic text-3xl md:text-5xl text-ivory leading-[1.2]">
            "We don't write stories. We forge cinematic relics for worlds that refuse to be quiet."
          </blockquote>
          <p className="mt-8 font-tech text-xs tracking-[0.3em] text-steel">— YAKIRA SPRINGS</p>
        </div>
      </section>

      {/* READER RATINGS PREVIEW */}
      <section className="relative py-32 px-6 bg-obsidian/50 overflow-hidden">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="// Reader ratings"
            title="Rated by readers."
            subtitle="A closer look at the stories, ratings, and reading platforms behind the Yakira Springs library."
            align="center"
          />
          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((r) => (
              <article key={r.name} className="glass-dark overflow-hidden rounded-xl border border-flame/10 hover:border-flame/40 hover:-translate-y-1 transition-all">
                <div className="flex gap-5 p-6">
                  <div className="w-24 shrink-0 aspect-[2/3] overflow-hidden rounded-md border border-flame/20">
                    <img src={r.cover} alt={r.name} loading="lazy" className="h-full w-full object-cover" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">{r.genre}</p>
                    <h3 className="mt-2 font-display text-xl tracking-wider leading-tight text-ivory">{r.name}</h3>
                    <div className="mt-3 flex gap-1 text-flame" aria-label={`Rated ${r.rating} out of 5`}>
                      {Array.from({ length: 5 }).map((_, i) => (<span key={i} className={i < Math.round(r.rating) ? "" : "text-steel/30"}>★</span>))}
                    </div>
                    <p className="mt-1 font-tech text-[9px] uppercase tracking-wider text-steel">{r.rating.toFixed(1)} / 5 · {r.reviewCount.toLocaleString()} reviews</p>
                  </div>
                </div>
                <div className="px-6 pb-6">
                  <p className="font-sans text-sm text-ivory/75 leading-relaxed">{r.text.slice(0, 170)}{r.text.length > 170 ? "…" : ""}</p>
                  <a href={r.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex font-tech text-[10px] uppercase tracking-widest text-flame hover:text-ivory transition-colors">
                    Read on {r.ref} ↗
                  </a>
                </div>
              </article>
            ))}
          </div>
          <div className="text-center mt-12 flex flex-wrap justify-center gap-6">
            <Link to="/reviews" className="font-tech text-xs uppercase tracking-widest text-flame hover:text-ivory">All reader ratings →</Link>
            <Link to="/books" className="font-tech text-xs uppercase tracking-widest text-steel hover:text-ivory">Explore the library →</Link>
          </div>
        </div>
      </section>

    </>
  );
}
