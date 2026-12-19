import { Link } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, ChevronLeft, ChevronRight, BookOpen } from "lucide-react";
import type { Book } from "@/data/site";

type YakiraHeroProps = {
  books: Book[];
  active: number;
  onChange: (index: number) => void;
};

export function YakiraHero({ books, active, onChange }: YakiraHeroProps) {
  if (!books.length) return null;

  const currentIndex = ((active % books.length) + books.length) % books.length;
  const book = books[currentIndex];
  const previous = books[(currentIndex + books.length - 1) % books.length];
  const next = books[(currentIndex + 1) % books.length];
  const excerpt = book.blurb.split(/\n\n/)[0];
  const move = (direction: number) => onChange((currentIndex + direction + books.length) % books.length);

  return (
    <section className="ys-hero grain" aria-label="Yakira Springs featured stories">
      <div className="ys-hero-wash ys-hero-wash--one" aria-hidden="true" />
      <div className="ys-hero-wash ys-hero-wash--two" aria-hidden="true" />
      <div className="ys-hero-inner">
        <div className="ys-hero-copy">
          <p className="ys-hero-eyebrow"><span aria-hidden="true" /> YAKIRA SPRINGS <i aria-hidden="true">/</i> STORY UNIVERSE</p>
          <h1>Find a story<br />that <em>stays with you.</em></h1>
          <p className="ys-hero-intro">
            Step into hockey romances, hidden wolf worlds, and complicated bonds—stories shaped by fierce loyalties, difficult choices, and second chances.
          </p>

          <div className="ys-featured-copy" aria-live="polite" aria-atomic="true">
            <div className="ys-featured-overline">
              <span>FEATURED STORY</span>
              <span>{String(currentIndex + 1).padStart(2, "0")} <i>/</i> {String(books.length).padStart(2, "0")}</span>
            </div>
            <p className="ys-featured-genre">{book.genre}</p>
            <h2>{book.title}</h2>
            <p className="ys-featured-excerpt">{excerpt}</p>
            <div className="ys-featured-tags">
              {book.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
            </div>
          </div>

          <div className="ys-hero-actions">
            <Link to="/books" className="ys-hero-button ys-hero-button--primary">
              View All Books <ArrowRight size={17} aria-hidden="true" />
            </Link>
            <Link to="/characters" className="ys-hero-button ys-hero-button--secondary">
              Talk to a Character <MessageCircle size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="ys-hero-controls" aria-label="Featured book carousel controls">
            <span className="ys-hero-count">{String(currentIndex + 1).padStart(2, "0")} <i>/</i> {String(books.length).padStart(2, "0")}</span>
            <div className="ys-hero-progress" role="group" aria-label="Choose a featured book">
              {books.map((item, index) => (
                <button
                  key={item.title}
                  type="button"
                  className={index === currentIndex ? "is-active" : ""}
                  onClick={() => onChange(index)}
                  aria-label={`Show featured book ${index + 1}: ${item.title}`}
                  aria-pressed={index === currentIndex}
                />
              ))}
            </div>
            <div className="ys-hero-arrows">
              <button type="button" onClick={() => move(-1)} aria-label="Previous featured book"><ChevronLeft size={17} /></button>
              <button type="button" onClick={() => move(1)} aria-label="Next featured book"><ChevronRight size={17} /></button>
            </div>
          </div>
        </div>

        <div className="ys-hero-art" aria-label={`Featured book cover: ${book.title}`}>
          <div className="ys-hero-art-glow" aria-hidden="true" />
          <div className="ys-hero-glass-panel ys-hero-glass-panel--one" aria-hidden="true" />
          <div className="ys-hero-glass-panel ys-hero-glass-panel--two" aria-hidden="true" />
          <div className="ys-hero-glass-panel ys-hero-glass-panel--three" aria-hidden="true" />

          <div className="ys-hero-back-cover ys-hero-back-cover--left" aria-hidden="true">
            <img src={previous.cover} alt="" />
          </div>
          <div className="ys-hero-back-cover ys-hero-back-cover--right" aria-hidden="true">
            <img src={next.cover} alt="" />
          </div>

          <div className="ys-hero-book-shadow" aria-hidden="true" />
          <div className="ys-hero-book-stage" key={book.title}>
            <div className="ys-hero-book-pages" aria-hidden="true" />
            <img src={book.cover} alt={`Cover of ${book.title}`} />
          </div>

          <div className="ys-hero-chip ys-hero-chip--one">
            <span className="ys-hero-chip-icon"><BookOpen size={13} /></span>
            <span>{book.genre}</span>
          </div>
          <div className="ys-hero-chip ys-hero-chip--two">
            <span className="ys-hero-chip-dot" />
            <span>{book.tags[0] || "Featured story"}</span>
          </div>
          <div className="ys-hero-chip ys-hero-chip--three">
            <span className="ys-hero-chip-dot" />
            <span>{book.tropes[0] || "A Yakira Springs story"}</span>
          </div>
          <div className="ys-hero-art-caption">
            <span>NOW IN THE SPOTLIGHT</span>
            <strong>{book.title}</strong>
          </div>
        </div>
      </div>

      <div className="ys-hero-scroll-cue" aria-hidden="true">
        <span>TURN THE PAGE</span><i />
      </div>
    </section>
  );
}
