import { Link } from "@tanstack/react-router";
import { books } from "@/data/site";
import { EmberField } from "@/components/EmberField";
import { SectionHeading } from "@/components/SectionHeading";

const characters = [
  { name: "Cole Martinez", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "Recessive Alpha · Rink Raiders captain", description: "Cole finally gets the chance to take revenge on his high-school bully, Alan Thompson. But his plan may be built on a mistaken assumption about who is really in control." },
  { name: "Alan Thompson", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "The former bully", description: "Alan disappeared during his second year of college. When Cole gets the chance to confront him again, their old dynamic takes an unexpected turn." },
  { name: "Calla Evernight", book: "A Nerd For The Hockey Alpha", role: "Med-school student", description: "Focused on surviving med school, Calla has no interest in romance or drama. She is not even a wolf—and has no idea werewolves exist—until Ronan calls her his mate." },
  { name: "Ronan Graymark", book: "A Nerd For The Hockey Alpha", role: "Alpha · Icewolves hockey captain", description: "A star hockey player and Alpha whose wolf is dying. Calla may be the only person who can save him, drawing them both into secrets and ancient bloodlines." },
  { name: "Jodie", book: "99 Times Divorced: My Alpha Husband Wants Me Back", role: "The wife choosing to leave", description: "After years of sacrificing her blood and happiness for her sister, Jodie decides to divorce her fated mate. A late pregnancy makes her fight to escape even more urgent." },
  { name: "Alpha Calden Ballard", book: "99 Times Divorced: My Alpha Husband Wants Me Back", role: "Jodie's fated mate", description: "Calden has loved Jodie for years, but his actions repeatedly put Enid first. When Jodie prepares to leave, he refuses to let her go." },
  { name: "Enid", book: "99 Times Divorced: My Alpha Husband Wants Me Back", role: "Jodie's sister", description: "Enid's illness has shaped Jodie's marriage and family life. Calden's willingness to do anything for her is at the heart of Jodie's painful choice." },
];

export function CharactersPage() {
  return (
    <>
      <section className="relative pt-40 pb-16 px-6 overflow-hidden border-b border-flame/10">
        <EmberField count={24} />
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="// Character archive"
            title="Meet the people inside the stories."
            subtitle="Meet the hockey captains, unlikely mates, and women fighting to reclaim their futures in Yakira Springs' novels."
          />
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {characters.map((character, index) => {
              const book = books.find((item) => item.title === character.book);
              if (!book) return null;
              return (
                <article key={character.name} className="group glass-dark overflow-hidden rounded-xl border border-flame/15 hover:border-flame/45 transition-all">
                  <div className="relative h-48 overflow-hidden">
                    <img src={book.cover} alt={book.title} loading="lazy" className="h-full w-full object-cover object-center opacity-55 transition-transform duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/25 to-transparent" />
                    <div className="absolute left-6 bottom-5">
                      <p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">{character.role}</p>
                      <h2 className="mt-2 font-display text-3xl tracking-wider text-ivory">{character.name}</h2>
                    </div>
                    <span className="absolute right-5 top-5 font-tech text-[9px] uppercase tracking-widest text-ivory/80">N° {String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="p-6">
                    <p className="font-sans text-sm leading-relaxed text-ivory/75">{character.description}</p>
                    <div className="mt-6 border-t border-border/60 pt-5">
                      <p className="font-tech text-[9px] uppercase tracking-[0.25em] text-steel">From the novel</p>
                      <p className="mt-2 font-display text-lg tracking-wider text-ivory">{book.title}</p>
                      <Link to="/books" className="mt-4 inline-flex font-tech text-[9px] uppercase tracking-widest text-flame hover:text-ivory transition-colors">
                        Explore the book →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
