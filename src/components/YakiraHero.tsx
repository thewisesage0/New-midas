import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, MessageCircle } from "lucide-react";
import type { Book } from "@/lib/books";
import { BookCover } from "@/components/BookCover";

type YakiraHeroProps = {
  books: Book[];
  active: number;
  onChange: (index: number) => void;
  onOpenChange: (open: boolean) => void;
};

const headlineWords = ["home.", "forever.", "second chances.", "you."];

export function YakiraHero({ books, active, onChange, onOpenChange }: YakiraHeroProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [bookOpen, setBookOpen] = useState(false);
  const finePointer = useRef(false);
  const artRef = useRef<HTMLDivElement | null>(null);
  const currentIndex = books.length ? ((active % books.length) + books.length) % books.length : 0;
  const book = books[currentIndex];
  const previous = books.length ? books[(currentIndex + books.length - 1) % books.length] : undefined;
  const next = books.length ? books[(currentIndex + 1) % books.length] : undefined;
  const platform = book?.links[0];
  const hasBook = Boolean(book);

  useEffect(() => {
    const pointerQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    const updatePointer = () => { finePointer.current = pointerQuery.matches; };
    updatePointer();
    pointerQuery.addEventListener("change", updatePointer);
    return () => pointerQuery.removeEventListener("change", updatePointer);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setWordIndex((index) => (index + 1) % headlineWords.length), 4000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setBookOpen(false);
    onOpenChange(false);
  }, [book?.id, onOpenChange]);

  useEffect(() => {
    const art = artRef.current;
    if (!art) return;
    const canParallax = window.matchMedia("(hover: hover) and (pointer: fine)").matches
      && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!canParallax) return;

    const layers = Array.from(art.querySelectorAll<HTMLElement>("[data-depth]"));
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      const bounds = art.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        layers.forEach((layer) => {
          const depth = Number(layer.dataset.depth || 1);
          layer.style.translate = (x * 13 * depth) + "px " + (y * 10 * depth) + "px";
        });
      });
    };
    const onLeave = () => {
      window.cancelAnimationFrame(frame);
      layers.forEach((layer) => { layer.style.translate = ""; });
    };
    art.addEventListener("pointermove", onMove);
    art.addEventListener("pointerleave", onLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      art.removeEventListener("pointermove", onMove);
      art.removeEventListener("pointerleave", onLeave);
    };
    // Books arrive after the first render, so attach once the artwork exists.
  }, [hasBook]);

  if (!book || !previous || !next) return null;

  const setOpen = (open: boolean) => {
    setBookOpen(open);
    onOpenChange(open);
  };
  const handleBookClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Desktop opens on hover; touch and keyboard users toggle the cover.
    if (finePointer.current && event.detail > 0) return;
    setOpen(!bookOpen);
  };

  return (
    <section className="ys-hero" aria-labelledby="ys-hero-title">
      <div className="ys-hero-copy">
        <p className="ys-hero-eyebrow">YAKIRA SPRINGS <span aria-hidden="true">·</span> STORY UNIVERSE</p>
        <h1 id="ys-hero-title">
          Love stories<br />
          that feel like<br />
          <span className="ys-word-cycle" aria-label={headlineWords[wordIndex]}>
            {headlineWords.map((word, index) => (
              <span key={word} className={index === wordIndex ? "is-current" : ""} aria-hidden="true">{word}</span>
            ))}
          </span>
        </h1>
        <p className="ys-hero-description">
          From former rivals and fated mates to a wife fighting to reclaim her future, discover romances where every bond changes everything.
        </p>

        <div className="ys-hero-actions">
          <Link to="/books" className="ys-button ys-button-primary">
            View All Books <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/characters" className="ys-button ys-button-secondary">
            Talk to a Character <MessageCircle size={17} aria-hidden="true" />
          </Link>
        </div>

        <div className="ys-author-signature" aria-label="Yakira Springs">
          <svg viewBox="0 0 360 112" role="img" aria-hidden="true">
            <path className="ys-signature-path" pathLength="1000" d="M18 76 C30 63 44 31 53 20 C61 10 66 24 59 43 C52 62 42 82 53 83 C65 84 80 52 91 36 C94 50 96 66 105 65 C117 64 126 43 135 42 C145 41 138 67 147 70 C158 74 169 48 180 43 C191 38 193 54 185 69 C179 81 185 83 196 72 C208 60 222 43 233 45 C244 47 234 66 245 69 C257 72 269 49 280 50 C292 51 282 71 294 74 C307 77 324 62 341 51" />
            <path className="ys-signature-path ys-signature-flourish" pathLength="1000" d="M24 91 C87 103 124 94 170 88 C219 82 268 88 337 78" />
          </svg>
        </div>

        <div className="ys-reader-proof" aria-label="Featured story genres">
          <div className="ys-genre-stack" aria-hidden="true"><span>H</span><span>P</span><span>W</span></div>
          <span><strong>Hockey.</strong> Paranormal. Werewolf romance.</span>
        </div>
      </div>

      <div className="ys-hero-art" ref={artRef} aria-label={"Featured Yakira Springs book: " + book.title}>
        <div className="ys-art-glow" aria-hidden="true" />
        <div className="ys-glass-panel ys-panel-one" data-depth="0.45" aria-hidden="true" />
        <div className="ys-glass-panel ys-panel-two" data-depth="0.75" aria-hidden="true" />
        <div className="ys-glass-panel ys-panel-three" data-depth="0.3" aria-hidden="true" />

        <div className="ys-reading-card" data-depth="0.35" aria-label={"Coming up next: " + next.title}>
          <BookCover src={next.cover} title={next.title} alt="" />
          <div className="ys-reading-caption">UP NEXT · {next.title}</div>
        </div>

        <div className="ys-book-stage" data-depth="1" onPointerEnter={() => { if (finePointer.current) setOpen(true); }} onPointerLeave={() => { if (finePointer.current) setOpen(false); }}>
          <div className="ys-book-shadow" aria-hidden="true" />
          <div className={"ys-book" + (bookOpen ? " is-open" : "")}>
            <div className="ys-book-pages" aria-hidden="true" />
            <div className="ys-book-spine" aria-hidden="true"><span>YAKIRA SPRINGS</span></div>
            <div className="ys-book-first-page" id={"ys-book-first-page-" + currentIndex} onClick={(event) => { if (bookOpen && (!(event.target instanceof Element) || !event.target.closest("a"))) setOpen(false); }}>
              <span className="ys-first-page-kicker">THE RELATIONSHIP</span>
              <p className="ys-first-page-line">{book.heroHook || "Two lives collide, and neither leaves unchanged."}</p>
              {platform ? (
                <a className="ys-chapter-link" href={platform.url} target="_blank" rel="noreferrer">Read on {platform.platform} <span aria-hidden="true">↗</span></a>
              ) : (
                <Link className="ys-chapter-link" to="/books">Explore the book <span aria-hidden="true">↗</span></Link>
              )}
            </div>
            <div className="ys-book-cover">
              <BookCover src={book.cover} title={book.title} alt={"Cover of " + book.title} eager />
              <div className="ys-cover-back" aria-hidden="true">A story worth<br />returning to.</div>
            </div>
            <button
              className="ys-book-open-control"
              type="button"
              aria-label={bookOpen ? "Close the book cover" : "Open the book to reveal its first page"}
              aria-expanded={bookOpen}
              aria-controls={"ys-book-first-page-" + currentIndex}
              onClick={handleBookClick}
            />
          </div>
          <span className="ys-book-label">FEATURED STORY · {String(currentIndex + 1).padStart(2, "0")} / {String(books.length).padStart(2, "0")}</span>
        </div>

        <div className="ys-info-chip ys-chip-one" data-depth="1.15">
          <span className="ys-chip-icon"><BookOpen size={12} aria-hidden="true" /></span>{book.genre}
        </div>
        <div className="ys-info-chip ys-chip-two" data-depth="1.3">
          <span className="ys-chip-icon"><span className="ys-chip-dot" /></span>{book.tropes[0] || book.tags[0] || "Featured story"}
        </div>
        <div className="ys-info-chip ys-chip-three" data-depth="1.1">
          <span className="ys-chip-icon"><span className="ys-chip-dot" /></span>{book.tropes[1] || book.tags[1] || "A Yakira Springs story"}
        </div>

        <div className="ys-reader-note ys-note-one"><span>{book.tropes[0] || book.tags[0]}</span></div>
        <div className="ys-reader-note ys-note-two"><span>{book.tropes[1] || book.tags[1] || book.genre}</span></div>
        <div className="ys-reader-note ys-note-three"><span>{book.tropes[2] || book.tags[2] || "Romance"}</span></div>

        <div className="ys-story-bubbles" aria-hidden="true">
          <div className="ys-story-bubble ys-story-ask">One more chapter?</div>
          <div className="ys-story-typing"><i /><i /><i /></div>
          <div className="ys-story-bubble ys-story-reply">Just one more.</div>
        </div>
      </div>

      <div className="ys-scroll-cue" aria-hidden="true">
        <span className="ys-plane-track">
          <svg className="ys-paper-plane" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="m21 3-7.2 18-3.7-7.1L3 10.2 21 3Z" /><path d="M10.1 13.9 21 3" />
          </svg>
        </span>
        <span>Turn the page</span>
      </div>
    </section>
  );
}
