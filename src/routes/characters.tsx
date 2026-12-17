import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { books } from "@/data/site";
import { EmberField } from "@/components/EmberField";
import { SectionHeading } from "@/components/SectionHeading";

const characters = [
  { name: "Serena", book: "Rise of the Dormant Hybrid", role: "The wolfless heroine", description: "Hunted after the fall of her pack, Serena seeks refuge with Elyndor's most powerful Alpha while pursuing the truth behind her parents' deaths." },
  { name: "Kaidon", book: "Rise of the Dormant Hybrid", role: "The powerful Alpha", description: "Serena's fated mate. Kaidon carries secrets that pull their story into a conflict far larger than revenge." },
  { name: "The Reborn Luna", book: "Betrayed by Blood, Reborn in Fury", role: "The second-chance heroine", description: "Murdered after discovering her husband's betrayal, she is sent back to the day he proposed—and chooses to turn the story around." },
  { name: "The Rival Alpha", book: "Betrayed by Blood, Reborn in Fury", role: "The unexpected ally", description: "A rival Alpha who has watched from the shadows, offering the heroine a dangerous alliance in her revenge." },
  { name: "Vivienne", book: "The Hockey Alpha's Fake Girlfriend", role: "The guarded heroine", description: "A young woman trying to escape a painful home life whose unexpected connection with Rafael changes the course of her life." },
  { name: "Rafael", book: "The Hockey Alpha's Fake Girlfriend", role: "The untouchable hockey alpha", description: "The boy everyone talks about and few truly know. His secrets make getting close to him a risk." },
  { name: "Ciara", book: "Rejected by the Alpha Heir, Mated to His Rival Brother", role: "The rejected mate", description: "Rejected at the mating ball and abandoned in the snow, Ciara is rescued by the one person her world fears." },
  { name: "Draven Stormclaw", book: "Rejected by the Alpha Heir, Mated to His Rival Brother", role: "The feared bastard son", description: "The notorious son who offers Ciara marriage after saving her, hiding a more protective side beneath his cold reputation." },
  { name: "Tessa", book: "Captive of the Feral Lycan King", role: "The wolfless survivor", description: "Sold as a sacrifice to the Feral Lycan King, Tessa survives his claim and discovers something dangerous within herself." },
  { name: "The Feral Lycan King", book: "Captive of the Feral Lycan King", role: "The feared ruler", description: "A king surrounded by power and madness whose connection to Tessa begins to awaken something he cannot control." },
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
            subtitle="From wolfless heroines and dangerous Alphas to guarded lovers and unexpected rivals, explore the characters behind the Yakira Springs novels."
          />
          <div className="mt-7 flex items-center gap-3 text-steel">
            <Sparkles size={15} className="text-flame" />
            <p className="font-tech text-[9px] uppercase tracking-[0.2em]">Profiles are based on the published story descriptions. AI character conversations are not active on this preview yet.</p>
          </div>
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
                        Explore the library →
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
