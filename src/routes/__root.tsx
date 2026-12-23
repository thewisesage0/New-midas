import { Outlet, useRouterState } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useSeo } from "@/lib/seo";

const PUBLIC_PAGES: Record<string, { title: string; description?: string }> = {
  "/": { title: "Yakira Springs — Romance Author" },
  "/books": { title: "Books — Yakira Springs", description: "Hockey, werewolf and omegaverse romance novels by Yakira Springs. Find where to read each one." },
  "/reviews": { title: "Story spotlights — Yakira Springs", description: "Editorial spotlights on the romance novels of Yakira Springs." },
  "/about": { title: "About — Yakira Springs", description: "About Yakira Springs, author of romance and paranormal fiction." },
};
const PRIVATE_PAGES: Record<string, string> = {
  "/auth": "Sign in", "/purchases": "My books", "/reset-password": "Reset password", "/profile": "Your profile", "/console": "Author desk", "/characters": "Characters",
  "/character-chat": "Character chat", "/group-chat": "Reader room", "/questions": "Reader Q&A",
};

export function RootLayout() {
  const path = useRouterState({ select: state => state.location.pathname.replace(/(.)\/$/, "$1") });
  // Book pages set their own tags.
  useSeo(path.startsWith("/books/") ? null
    : PUBLIC_PAGES[path] ?? { title: `${PRIVATE_PAGES[path] ?? "Page not found"} — Yakira Springs`, noindex: true });
  return (
    <div className="relative min-h-screen bg-background">
      <SiteHeader />
      <main className="relative">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
