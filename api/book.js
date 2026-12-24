// Serves /books/:slug with the book's own tags and text, for crawlers and link previews.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { breadcrumbs, coverAddress, escapeHtml, plain, publishedBooks, siteUrl, withTags } from "./_site.js";

export default async function handler(req, res) {
  let html = await readFile(join(process.cwd(), "dist/index.html"), "utf8");
  const slug = String(req.query.slug || "");
  let status = 200;
  try {
    const [book] = /^[a-z0-9-]+$/.test(slug) ? await publishedBooks(`&slug=eq.${slug}`) : [];
    if (!book) status = 404;
    else {
      const base = siteUrl(req);
      const path = `/books/${slug}`;
      const description = plain(book.short_blurb || book.description).slice(0, 200);
      const image = coverAddress(book.cover_path, base);
      html = withTags(html, req, {
        path,
        title: `${book.title} — Yakira Springs`,
        description,
        image,
        data: {
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "Book", name: book.title, url: base + path, author: { "@type": "Person", name: "Yakira Springs", url: `${base}/about` }, description, genre: book.genre, image, inLanguage: "en" },
            breadcrumbs(base, [["Home", "/"], ["Books", "/books"], [book.title, path]]),
          ],
        },
        text: `<h1>${escapeHtml(book.title)}</h1><p>${escapeHtml(book.genre)} by Yakira Springs</p><p>${escapeHtml(book.description || book.short_blurb || "")}</p><p><a href="/books">All books</a></p>`,
      });
    }
  } catch (error) {
    // The app can still load the book in the browser.
    console.error(error);
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(status).send(html);
}
