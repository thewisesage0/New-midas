import { Outlet } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export function RootLayout() {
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
