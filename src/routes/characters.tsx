import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, MessageCircle } from "lucide-react";
import { books, type Book } from "@/data/site";
import { EmberField } from "@/components/EmberField";
import { SectionHeading } from "@/components/SectionHeading";
import { AuthWall } from "@/components/AuthWall";
import { supabase } from "@/lib/supabase";

const db = supabase as any;

const fallbackCharacters = [
  { name: "Cole Martinez", slug: "cole-martinez", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "Recessive Alpha · Rink Raiders captain", description: "Cole returns with a plan to confront his former high-school bully, Alan Thompson. The power dynamic between them is not what he expects." },
  { name: "Alan Thompson", slug: "alan-thompson", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "Cole's former bully", description: "Alan disappeared during his second year of college. His return brings the old dynamic with Cole into unfamiliar territory." },
];

type CharacterCard = { name: string; slug: string; book: string; role: string; description: string; cover?: string };

function CharactersLibrary() {
  const [characters, setCharacters] = useState<CharacterCard[]>(fallbackCharacters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      const [{ data: rows }, { data: bookRows }] = await Promise.all([
        db.from("ai_characters").select("id,name,slug,role_label,description,book_id,is_active,sort_order").eq("is_active", true).order("sort_order"),
        db.from("books").select("id,title,cover_path"),
      ]);
      if (!alive) return;
      if (rows) {
        const bookMap = new Map((bookRows ?? []).map((book: any) => [book.id, book]));
        const mapped = rows.map((row: any) => {
          const linked = row.book_id ? bookMap.get(row.book_id) as any : null;
          const fallback = fallbackCharacters.find(item => item.name.toLowerCase() === row.name.toLowerCase());
          return {
            name: row.name,
            slug: row.slug,
            book: linked?.title || fallback?.book || "Yakira Springs story",
            role: row.role_label || fallback?.role || "Story character",
            description: row.description || fallback?.description || "",
            cover: linked?.cover_path || undefined,
          };
        });
        setCharacters(mapped);
      }
      setLoading(false);
    }
    void load();
    return () => { alive = false; };
  }, []);

  return (
    <>
      <section className="relative pt-40 pb-16 px-6 overflow-hidden border-b border-flame/10">
        <EmberField count={18} />
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading eyebrow="// Character archive" title="Meet the people inside the stories." subtitle="Step into the world of Cole Martinez and Alan Thompson. Talk with them about the story without crossing your chapter progress." />
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-flame/20 bg-flame/5 px-4 py-2 font-tech text-[8px] uppercase tracking-[0.2em] text-flame"><Bot size={13} /> Two character conversations</div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="mx-auto max-w-6xl">
          {loading && <p className="mb-5 text-center font-tech text-[9px] uppercase tracking-widest text-steel">Loading the character archive…</p>}
          <div className="grid gap-7 md:grid-cols-2">
            {characters.map((character, index) => {
              const book = books.find((item: Book) => item.title === character.book);
              const cover = character.cover || book?.cover;
              return (
                <article key={character.slug} className="group glass-dark overflow-hidden rounded-xl border border-flame/15 hover:border-flame/45 transition-all">
                  <div className="relative h-64 overflow-hidden">
                    {cover && <img src={cover} alt={character.book} loading="lazy" decoding="async" className="h-full w-full object-cover object-center opacity-55 transition-transform duration-700 group-hover:scale-105" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-card via-card/25 to-transparent" />
                    <div className="absolute left-6 bottom-5">
                      <p className="font-tech text-[9px] uppercase tracking-[0.3em] text-flame">{character.role}</p>
                      <h2 className="mt-2 font-display text-4xl tracking-wider text-ivory">{character.name}</h2>
                    </div>
                    <span className="absolute right-5 top-5 font-tech text-[9px] uppercase tracking-widest text-ivory/80">N° {String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <div className="p-6">
                    <p className="font-sans text-sm leading-relaxed text-ivory/75">{character.description}</p>
                    <div className="mt-6 border-t border-border/60 pt-5">
                      <p className="font-tech text-[9px] uppercase tracking-[0.25em] text-steel">From the novel</p>
                      <p className="mt-2 font-display text-lg tracking-wider text-ivory">{character.book}</p>
                      <a href={`/character-chat?character=${encodeURIComponent(character.slug)}`} className="mt-5 inline-flex items-center gap-2 rounded-full border border-flame bg-flame/15 px-6 py-3 font-tech text-[9px] uppercase tracking-widest text-ivory hover:bg-flame/25"><MessageCircle size={13} /> Chat with {character.name}</a>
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

export function CharactersPage() {
  return <AuthWall><CharactersLibrary /></AuthWall>;
}
