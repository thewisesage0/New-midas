import { Outlet, useRouterState } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { useSeo } from "@/lib/seo";

const PUBLIC_PAGES: Record<string, { title: string; description?: string }> = {
  "/": { title: "Yakira Springs — Romance Author | Official Website", description: "The official website of Yakira Springs, author of MM hockey romance, omegaverse and werewolf romance novels. Explore her books, characters and reader community." },
  "/books": { title: "Yakira Springs Books — Hockey, Omegaverse and Werewolf Romance", description: "All books by Yakira Springs: MM hockey romance, omegaverse and werewolf romance novels, with links to read each one." },
  "/reviews": { title: "Story spotlights — Yakira Springs", description: "Editorial spotlights on the romance novels of Yakira Springs." },
  "/about": { title: "About Yakira Springs — Romance Author", description: "Yakira Springs writes romance and paranormal fiction: MM hockey romance, omegaverse and werewolf romance. Meet the author behind Knotting On Ice." },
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
