import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AuthWall } from "@/components/AuthWall";
import { downloadBook, pay } from "@/lib/pay";

type Owned = { bookId: string; title: string; isTest: boolean };

function Library() {
  const [books, setBooks] = useState<Owned[] | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        // Paystack sends the buyer back here with a reference. The server checks it with Paystack.
        const reference = new URLSearchParams(window.location.search).get("reference");
        if (reference) {
          setNotice("Checking your payment…");
          const { status } = await pay<{ status: string }>({ action: "verify", reference });
          setNotice(status === "completed" ? "Payment confirmed. Your book is ready."
            : status === "failed" ? "That payment didn’t go through."
            : "We haven’t received confirmation yet. If you paid, refresh this page in a minute.");
        }
        setBooks((await pay<{ books: Owned[] }>({ action: "library" })).books);
      } catch (e) {
        setNotice("");
        setError(e instanceof Error ? e.message : "Your books could not be loaded.");
      }
    })();
  }, []);

  return (
    <section className="min-h-[78vh] px-5 pb-24 pt-36">
      <div className="mx-auto max-w-3xl">
        <h1 className="font-display text-4xl text-ink md:text-6xl">My books.</h1>
        {notice && <p role="status" className="mt-4 text-sm text-ink">{notice}</p>}
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {books?.length === 0 && <p className="mt-6 text-subtle">Books you buy appear here. <Link to="/books" className="text-brand underline">Browse the books</Link></p>}
        <ul className="mt-8 space-y-3">
          {books?.map(book => (
            <li key={book.bookId} className="panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand/20 p-5">
              <span className="text-ink">{book.title}{book.isTest && <span className="ml-2 text-xs text-subtle">test purchase</span>}</span>
              <button onClick={() => void downloadBook(book.bookId).catch(e => setError(e.message))} className="rounded-full bg-brand px-6 py-3 text-xs font-semibold text-white hover:bg-brand-deep">Download</button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function PurchasesPage() {
  return <AuthWall><Library /></AuthWall>;
}
