// robots.txt and sitemap.xml, built from the live catalogue.
import { escapeHtml, publishedBooks, siteUrl } from "./_site.js";

export default async function handler(req, res) {
  const base = siteUrl(req);
  if (req.query.file === "robots") {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    return res.status(200).send(`User-agent: *\nAllow: /\nDisallow: /console\nDisallow: /profile\n\nSitemap: ${base}/sitemap.xml\n`);
  }
  try {
    const books = await publishedBooks("&order=title");
    const entries = [
      ...["/", "/books", "/reviews", "/about"].map(path => ({ path })),
      ...books.map(book => ({ path: `/books/${book.slug}`, modified: book.updated_at })),
    ];
    const urls = entries.map(({ path, modified }) => `<url><loc>${escapeHtml(base + path)}</loc>${modified ? `<lastmod>${modified.slice(0, 10)}</lastmod>` : ""}</url>`).join("");
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, s-maxage=300");
    return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`);
  } catch (error) {
    console.error(error);
    return res.status(503).send("Sitemap temporarily unavailable");
  }
}
