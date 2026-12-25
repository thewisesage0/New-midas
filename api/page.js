// Serves /books, /about and /reviews with their own tags and links.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { breadcrumbs, escapeHtml, plain, publishedBooks, siteUrl, withTags } from "./_site.js";

// Keep the titles and descriptions in step with PUBLIC_PAGES in src/routes/__root.tsx.
const PAGES = {
  home: { name: "Yakira Springs", heading: "Yakira Springs, romance author", title: "Yakira Springs — Romance Author | Official Website", description: "The official website of Yakira Springs, author of MM hockey romance, omegaverse and werewolf romance novels. Explore her books, characters and reader community." },
  books: { name: "Books", heading: "Books by Yakira Springs", title: "Yakira Springs Books — Hockey, Omegaverse and Werewolf Romance", description: "All books by Yakira Springs: MM hockey romance, omegaverse and werewolf romance novels, with links to read each one." },
  about: { name: "About", heading: "About Yakira Springs", title: "About Yakira Springs — Romance Author", description: "Yakira Springs writes romance and paranormal fiction: MM hockey romance, omegaverse and werewolf romance. Meet the author behind Knotting On Ice." },
  reviews: { name: "Story spotlights", title: "Story spotlights — Yakira Springs", description: "Editorial spotlights on the romance novels of Yakira Springs." },
};

export default async function handler(req, res) {
  let html = await readFile(join(process.cwd(), "dist/index.html"), "utf8");
  const key = String(req.query.page || "");
  const page = Object.hasOwn(PAGES, key) ? PAGES[key] : null;
  if (page) {
    const base = siteUrl(req);
    const path = key === "home" ? "/" : `/${key}`;
    let books = [];
    try { books = await publishedBooks("&order=title"); }
    catch (error) { console.error(error); }
    const graph = key === "home" ? [] : [breadcrumbs(base, [["Home", "/"], [page.name, path]])];
    if (key === "books" && books.length) {
      graph.push({ "@type": "ItemList", itemListElement: books.map((book, i) => ({ "@type": "ListItem", position: i + 1, name: book.title, url: `${base}/books/${book.slug}` })) });
    }
    const list = books.map(book => `<li><a href="/books/${escapeHtml(book.slug)}">${escapeHtml(book.title)}</a>: ${escapeHtml(plain(book.short_blurb || book.description).slice(0, 200))}</li>`).join("");
    html = withTags(html, req, {
      path, title: page.title, description: page.description,
      data: graph.length ? { "@context": "https://schema.org", "@graph": graph } : null,
      text: `<h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p><ul>${list}</ul><p><a href="/books">Books</a> · <a href="/about">About Yakira Springs</a></p>`,
    });
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(page ? 200 : 404).send(html);
}
