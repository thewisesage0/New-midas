import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, MessageCircle } from "lucide-react";
import { coverUrl } from "@/lib/books";
import { BookCover } from "@/components/BookCover";
import { SectionHeading } from "@/components/SectionHeading";
import { AuthWall } from "@/components/AuthWall";
import { supabase } from "@/lib/supabase";

const db = supabase as any;

const fallbackCharacters = [
  { name: "Cole Martinez", slug: "cole-martinez", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "Recessive Alpha · Rink Raiders captain", description: "Cole returns with a plan to confront his former high-school bully, Alan Thompson. The power dynamic between them is not what he expects." },
  { name: "Alan Thompson", slug: "alan-thompson", book: "Knotting My Bully On Ice: Scentless Obsession 2", role: "Cole's former bully", description: "Alan disappeared during his second year of college. His return brings the old dynamic with Cole into unfamiliar territory." },
];

type CharacterCard = { name: string; slug: string; book: string; role: string; description: string; cover?: string; portrait?: string };

function CharactersLibrary() {
  const [characters, setCharacters] = useState<CharacterCard[]>(fallbackCharacters);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    async function load() {
      const [{ data: rows }, { data: bookRows }] = await Promise.all([
        db.from("ai_characters").select("id,name,slug,role_label,description,book_id,is_active,sort_order,avatar_path").eq("is_active", true).order("sort_order"),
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
            cover: coverUrl(linked?.cover_path) || undefined,
            portrait: coverUrl(row.avatar_path) || undefined,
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
      <section className="relative pt-40 pb-16 px-6 overflow-hidden border-b border-brand/10">
        <div className="relative mx-auto max-w-7xl">
          <SectionHeading eyebrow="Character archive" title="Meet the people inside the stories." subtitle="Step into the stories. Talk with the characters without crossing your chapter progress." />
          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-2 font-tech text-[11px] uppercase tracking-[0.14em] text-brand"><Bot size={13} /> {characters.length} character {characters.length === 1 ? "conversation" : "conversations"}</div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="mx-auto max-w-6xl">
          {loading && <p className="mb-5 text-center font-tech text-[11px] uppercase tracking-widest text-subtle">Loading the character archive…</p>}
          <div className="grid gap-7 md:grid-cols-2">
            {characters.map((character, index) => {
              return (
                <article key={character.slug} className="group panel overflow-hidden rounded-xl border border-brand/15 hover:border-brand/45 transition-all">
                  <div className="relative h-64 overflow-hidden bg-paper">
                    {character.portrait
                      ? <img src={character.portrait} alt={character.name} className="h-full w-full object-cover object-[50%_20%] transition-transform duration-700 group-hover:scale-105" />
                      : character.cover && <BookCover src={character.cover} title={character.book} className="object-top transition-transform duration-700 group-hover:scale-105" />}
                  </div>
                  <div className="p-6">
                    <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">{character.role}</p>
                    <h2 className="mt-2 mb-3 font-display text-4xl text-ink">{character.name}</h2>
                    <p className="font-sans text-sm leading-relaxed text-ink/75">{character.description}</p>
                    <div className="mt-6 border-t border-border/60 pt-5">
                      <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-subtle">From the novel</p>
                      <p className="mt-2 font-display text-lg text-ink">{character.book}</p>
                      <a href={`/character-chat?character=${encodeURIComponent(character.slug)}`} className="mt-5 inline-flex items-center gap-2 rounded-full border border-brand bg-brand px-6 py-3 font-tech text-[11px] uppercase tracking-widest text-white hover:bg-brand-deep"><MessageCircle size={13} /> Chat with {character.name}</a>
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
