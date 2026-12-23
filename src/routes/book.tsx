import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { BuyBook } from "@/components/BuyBook";
import { BookCover } from "@/components/BookCover";
import { useBooks } from "@/lib/books";
import { useSeo } from "@/lib/seo";

export function BookPage() {
  const { slug } = useParams({ strict: false }) as { slug: string };
  const { data: books, isPending, isError } = useBooks();
  const book = books?.find(item => item.slug === slug);
  useSeo(book
    ? { title: `${book.title} — Yakira Springs`, description: book.blurb.slice(0, 200) }
    : isPending ? null : { title: "Book not found — Yakira Springs", noindex: true });

  if (!book) {
    return (
      <section className="grid min-h-[70vh] place-items-center px-6 pt-32 text-center">
        <div>
          <p role="status" className="text-subtle">{isPending ? "Opening the book…" : isError ? "The book could not be loaded. Please refresh the page." : "That book isn’t in the library."}</p>
          <Link to="/books" className="mt-5 inline-block text-brand underline">See all books</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="px-6 pb-24 pt-32">
      <div className="mx-auto max-w-5xl">
        <Link to="/books" className="inline-flex items-center gap-2 text-xs text-subtle hover:text-brand"><ArrowLeft size={14} /> All books</Link>
        <div className="mt-6 grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <div className="aspect-[2/3] self-start overflow-hidden rounded-xl shadow-deep"><BookCover src={book.cover} title={book.title} eager /></div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-brand">{book.genre}</p>
            <h1 className="mt-3 font-display text-4xl leading-none text-ink md:text-6xl">{book.title}</h1>
            <p className="mt-2 text-sm text-subtle">by Yakira Springs</p>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-ink/85">{book.description}</p>
            <BuyBook bookId={book.id} slug={book.slug} fallbackPrice={book.price} />
            <ul className="mt-6 flex flex-wrap gap-2">{(book.tropes.length ? book.tropes : book.tags).map(item => <li key={item} className="rounded-full border border-brand/30 px-3 py-1 text-[11px] text-ink/80">{item}</li>)}</ul>
            <div className="mt-8 flex flex-wrap gap-3">
              {book.links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noreferrer" className="rounded-full bg-brand px-6 py-3 text-xs font-semibold text-white hover:bg-brand-deep">{link.kind === "video" ? "Watch on" : "Read on"} {link.platform} ↗</a>)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
