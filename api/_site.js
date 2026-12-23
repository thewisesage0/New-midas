// Shared helpers for the two SEO functions. Files starting with "_" are not routes.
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
