// Serves /books/:slug with the book's own tags, for link previews that don't run JavaScript.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { approvedUrl, coverAddress, escapeHtml, publishedBooks, siteUrl } from "./_site.js";

export default async function handler(req, res) {
  let html = await readFile(join(process.cwd(), "dist/index.html"), "utf8");
  const slug = String(req.query.slug || "");
  let status = 200;
  try {
    const [book] = /^[a-z0-9-]+$/.test(slug) ? await publishedBooks(`&slug=eq.${slug}`) : [];
    if (!book) status = 404;
    else {
      const base = siteUrl(req);
      const title = `${book.title} — Yakira Springs`;
      const description = (book.short_blurb || book.description || "").replace(/\s+/g, " ").slice(0, 200);
      const image = coverAddress(book.cover_path, base);
      const data = { "@context": "https://schema.org", "@type": "Book", name: book.title, author: { "@type": "Person", name: "Yakira Springs" }, description, genre: book.genre, image };
      const set = (pattern, value) => { html = html.replace(pattern, (_, start, end) => start + escapeHtml(value) + end); };
      set(/(<title>)[^<]*(<\/title>)/, title);
      for (const [name, value] of [["description", description], ["og:title", title], ["og:description", description], ["og:image", image]]) {
        set(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*(")`), value);
      }
      const canonical = approvedUrl ? `<link rel="canonical" href="${approvedUrl}/books/${slug}" />` : "";
      html = html.replace("</head>", () => `${canonical}<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script></head>`);
    }
  } catch (error) {
    // The app can still load the book in the browser.
    console.error(error);
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(status).send(html);
}
