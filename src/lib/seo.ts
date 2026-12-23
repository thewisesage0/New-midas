import { useEffect } from "react";

export const DEFAULT_DESCRIPTION = "From former rivals and fated mates to a wife fighting to reclaim her future, discover romances by Yakira Springs where every bond changes everything.";

type Seo = { title: string; description?: string; noindex?: boolean };

function setTag(selector: string, create: () => HTMLElement, attribute: string, value: string | null) {
  let tag = document.head.querySelector<HTMLElement>(selector);
  if (value === null) { tag?.remove(); return; }
  if (!tag) { tag = create(); document.head.appendChild(tag); }
  tag.setAttribute(attribute, value);
}

/** Keeps the tab title and meta tags in step with the page. Pass null to leave them alone. */
export function useSeo(seo: Seo | null) {
  const { title, description = DEFAULT_DESCRIPTION, noindex = false } = seo ?? { title: "" };
  useEffect(() => {
    if (!title) return;
    document.title = title;
    for (const [key, name, value] of [
      ["name", "description", description],
      ["property", "og:title", title],
      ["property", "og:description", description],
      ["name", "robots", noindex ? "noindex" : null],
    ] as const) {
      setTag(`meta[${key}="${name}"]`, () => { const tag = document.createElement("meta"); tag.setAttribute(key, name); return tag; }, "content", value);
    }
    const site = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "");
    setTag('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", site && !noindex ? site + window.location.pathname : null);
  }, [title, description, noindex]);
}
