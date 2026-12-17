import { Link } from "@tanstack/react-router";
import { SectionHeading } from "@/components/SectionHeading";
import { EmberField } from "@/components/EmberField";
import { reviews } from "@/data/site";

export function ReviewsPage() {
  const totalReviews = reviews.reduce((sum, item) => sum + item.reviewCount, 0);
  const weightedRating = totalReviews
    ? reviews.reduce((sum, item) => sum + item.rating * item.reviewCount, 0) / totalReviews
    : 0;

  const stats = [
    { value: String(reviews.length), label: "Published novels" },
    { value: totalReviews.toLocaleString(), label: "Platform reviews" },
    { value: `${weightedRating.toFixed(1)} / 5`, label: "Weighted average rating" },
  ];

  return (
    <>
      <section className="relative pt-40 pb-16 px-6 overflow-hidden border-b border-flame/10">
        <EmberField count={25} />
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="// Reader ratings"
            title="Stories readers return to."
            subtitle="Ratings and review counts for the five novels in the Yakira Springs library."
          />
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {stats.map((stat) => (
              <div key={stat.label} className="glass-dark rounded-xl border border-flame/15 p-6">
                <p className="font-display text-4xl md:text-5xl text-flame text-glow-flame">{stat.value}</p>
                <p className="mt-2 font-tech text-[9px] uppercase tracking-[0.25em] text-steel">{stat.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-24 px-6 overflow-hidden">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 md:grid-cols-2">
            {reviews.map((book, i) => (
              <article
                key={book.name}
                className="group glass-dark overflow-hidden rounded-xl border border-flame/15 hover:border-flame/50 transition-all duration-500"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div className="grid grid-cols-[112px_1fr] sm:grid-cols-[160px_1fr] gap-5 p-5 sm:p-7">
                  <div className="aspect-[2/3] overflow-hidden rounded-md border border-flame/25">
                    <img src={book.cover} alt={book.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
                  </div>
                  <div className="min-w-0 flex flex-col">
                    <p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">{book.genre}</p>
                    <h2 className="mt-2 font-display text-2xl sm:text-3xl tracking-wider leading-tight text-ivory">{book.name}</h2>
                    <div className="mt-4 flex items-center gap-2 text-flame" aria-label={`Rated ${book.rating} out of 5`}>
                      <span className="tracking-widest">★★★★★</span>
                      <span className="font-tech text-[10px] text-steel">{book.rating.toFixed(1)} / 5</span>
                    </div>
                    <p className="mt-1 font-tech text-[9px] uppercase tracking-wider text-steel">{book.reviewCount.toLocaleString()} platform reviews</p>
                    <p className="mt-4 font-sans text-sm text-ivory/75 leading-relaxed line-clamp-4">{book.text}</p>
                    <a href={book.url} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-2 font-tech text-[10px] uppercase tracking-widest text-flame hover:text-ivory transition-colors">
                      Read on {book.ref} <span>↗</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-20 text-center">
            <p className="font-luxury italic text-steel text-lg mb-6">Find the story that stays with you.</p>
            <Link to="/books" className="magnetic-glow group inline-flex items-center gap-3 rounded-full border border-flame bg-flame/15 px-10 py-4 font-tech text-xs uppercase tracking-[0.3em] text-ivory glow-flame">
              Explore all books <span className="text-flame group-hover:translate-x-1 transition-transform">→</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
