import { Link } from "@tanstack/react-router";

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-9xl text-brand">404</h1>
        <h2 className="mt-4 font-display text-2xl text-ink">Page not found</h2>
        <p className="mt-2 font-sans text-sm text-subtle">The page you were looking for isn’t here.</p>
        <div className="mt-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-brand bg-brand px-6 py-3 font-tech text-xs uppercase tracking-widest text-white hover:bg-brand-deep transition-all"
          >
            Return home <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
