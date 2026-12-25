// Shared helpers for the two SEO functions. Files starting with "_" are not routes.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** The built page. On Vercel it is renamed app.html, so "/" reaches the page function instead of the plain file. */
export async function appShell() {
  for (const name of ["app.html", "index.html"]) {
    try { return await readFile(join(process.cwd(), "dist", name), "utf8"); } catch {}
  }
  throw new Error("Built page not found");
}
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;

export const approvedUrl = (process.env.VITE_SITE_URL || "").replace(/\/$/, "");
export const siteUrl = req => approvedUrl || `https://${req.headers["x-forwarded-host"] || req.headers.host}`;

/** Reads published books with the public key, so row-level security still applies. */
export async function publishedBooks(filter = "") {
  const response = await fetch(`${supabaseUrl}/rest/v1/books?is_published=eq.true&select=slug,title,genre,short_blurb,description,cover_path,updated_at${filter}`, {
    headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`Books request failed: ${response.status}`);
  return response.json();
}

export function coverAddress(path, base) {
  if (!path) return `${base}/og.jpg`;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith("/images/")) return base + path;
  return `${supabaseUrl}/storage/v1/object/public/book-covers/${path.replace(/^\/?(book-covers\/)?/, "")}`;
}

export const escapeHtml = value => String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Writes a page's own tags into the built index.html, for crawlers that don't run JavaScript. */
export function withTags(html, req, { path, title, description, image, data, text }) {
  const base = siteUrl(req);
  const set = (pattern, value) => { html = html.replace(pattern, (_, start, end) => start + escapeHtml(value) + end); };
  set(/(<title>)[^<]*(<\/title>)/, title);
  for (const [name, value] of [["description", description], ["og:title", title], ["og:description", description], ["og:image", image]]) {
    if (value) set(new RegExp(`(<meta (?:name|property)="${name}" content=")[^"]*(")`), value);
  }
  // The share image's size and description only fit the default picture.
  if (image) html = html.replace(/\s*<meta property="og:image:(?:width|height|alt)"[^>]*>/g, "");
  const head = [
    `<meta property="og:url" content="${escapeHtml(base + path)}" />`,
    approvedUrl ? `<link rel="canonical" href="${escapeHtml(approvedUrl + path)}" />` : "",
    data ? `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>` : "",
  ].join("");
  return html.replace("</head>", () => `${head}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root"></div>${text ? `<noscript>${text}</noscript>` : ""}`);
}

export const breadcrumbs = (base, trail) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: base + path })),
});

export const plain = value => String(value || "").replace(/\s+/g, " ").trim();
