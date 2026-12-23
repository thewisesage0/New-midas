import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";

const db = supabase as any;

export type BookLink = { platform: string; url: string; kind: string };

export type Book = {
  id: string;
  slug: string;
  title: string;
  cover: string | null;
  genre: string;
  tags: string[];
  tropes: string[];
  heroHook: string;
  blurb: string;
  description: string;
  links: BookLink[];
  featured: boolean;
  price: string | null;
};

export const isWebUrl = (value: string) => /^https?:\/\//i.test(value);

/** A cover is a full URL, a bundled /images/ file, or a path in the book-covers bucket. */
export function coverUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (isWebUrl(path) || path.startsWith("/images/")) return path;
  const key = path.replace(/^\/?(book-covers\/)?/, "");
  return db.storage.from("book-covers").getPublicUrl(key).data.publicUrl;
}

export function bookLinks(row: { external_links?: unknown; external_reading_url?: string | null }): BookLink[] {
  const links = (Array.isArray(row.external_links) ? row.external_links : [])
    .filter((link: any) => typeof link?.url === "string" && isWebUrl(link.url))
    .map((link: any) => ({ platform: String(link.platform || "Read online"), url: link.url, kind: String(link.kind || "reading") }));
  if (!links.length && row.external_reading_url && isWebUrl(row.external_reading_url)) {
    return [{ platform: "Read online", url: row.external_reading_url, kind: "reading" }];
  }
  return links;
}

function toBook(row: any): Book {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    cover: coverUrl(row.cover_path),
    genre: row.genre,
    tags: row.tags ?? [],
    tropes: row.tropes ?? [],
    heroHook: row.hero_hook ?? "",
    blurb: row.short_blurb || row.description,
    description: row.description || row.short_blurb,
    links: bookLinks(row),
    featured: row.is_featured,
    price: row.is_for_sale && row.price_minor
      ? new Intl.NumberFormat("en", { style: "currency", currency: row.currency }).format(row.price_minor / 100)
      : null,
  };
}

export function useBooks() {
  return useQuery({
    queryKey: ["books", "published"],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await db.from("books")
        .select("id,slug,title,cover_path,genre,tags,tropes,hero_hook,short_blurb,description,external_links,external_reading_url,is_featured,is_for_sale,price_minor,currency")
        .eq("is_published", true)
        .order("created_at", { ascending: false })
        .order("title");
      if (error) throw error;
      return (data ?? []).map(toBook) as Book[];
    },
  });
}
