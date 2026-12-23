import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/contexts/AuthContext";
import { downloadBook, money, pay } from "@/lib/pay";

type Status = { mode: "test" | "live" | null; owned: boolean; canBuy: boolean; signInToBuy: boolean; price: { amount: number; currency: string } | null };

/** Buy or download button. `fallbackPrice` is shown while checkout isn't open. */
export function BuyBook({ bookId, slug, fallbackPrice }: { bookId: string; slug: string; fallbackPrice: string | null }) {
  const { user, loading } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { data } = useQuery({
    queryKey: ["pay-status", bookId, user?.id ?? null],
    enabled: !loading,
    retry: false,
    queryFn: () => pay<Status>({ action: "status", bookId }),
  });

  async function run(action: () => Promise<void>) {
    setBusy(true); setError("");
    try { await action(); }
    catch (e) { setError(e instanceof Error ? e.message : "Something went wrong."); }
    setBusy(false);
  }

  const price = data?.price ? money(data.price.amount, data.price.currency) : fallbackPrice;
  const button = "inline-flex rounded-full bg-brand px-7 py-3 text-xs font-semibold text-white hover:bg-brand-deep disabled:opacity-50";

  return (
    <div className="mt-6">
      {data?.owned ? <button onClick={() => void run(() => downloadBook(bookId))} disabled={busy} className={button}>Download your copy</button>
        : data?.canBuy ? <button onClick={() => void run(async () => { window.location.assign((await pay<{ url: string }>({ action: "checkout", bookId })).url); })} disabled={busy} className={button}>{busy ? "Opening checkout…" : `Buy · ${price}`}</button>
        : data?.signInToBuy ? <Link to="/auth" search={{ next: `/books/${slug}` } as never} className={button}>Sign in to buy · {price}</Link>
        : fallbackPrice ? <p className="text-sm text-ink">{fallbackPrice} · direct purchase coming soon</p> : null}
      {data?.mode === "test" && data.canBuy && <p className="mt-2 text-xs text-subtle">Test mode: only you can see this button, and no real money moves.</p>}
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
    </div>
  );
}
