import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { money } from "@/lib/pay";

const db = supabase as any;

export function AuthorSales() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      const { data, error: loadError } = await db.from("purchases")
        .select("id,user_id,amount_minor,net_minor,currency,status,is_test,created_at,payment_reference,books(title)")
        .order("created_at", { ascending: false }).limit(200);
      if (loadError) { setError(loadError.message); return; }
      const ids = [...new Set((data ?? []).map((row: any) => row.user_id))];
      const people = ids.length ? (await db.from("profiles").select("id,username").in("id", ids)).data ?? [] : [];
      const names = Object.fromEntries(people.map((person: any) => [person.id, person.username]));
      setRows((data ?? []).map((row: any) => ({ ...row, buyer: names[row.user_id] ?? "reader" })));
    })();
  }, []);

  if (error) return <p role="alert" className="mt-8 text-sm text-red-700">{error}</p>;
  if (!rows) return <p role="status" className="mt-8 text-sm text-subtle">Loading sales…</p>;
  if (!rows.length) return <p className="mt-8 text-sm text-subtle">No purchases yet.</p>;
  return (
    <div className="mt-8 overflow-x-auto">
      <p className="mb-3 text-xs text-subtle">The latest {rows.length} purchase attempts. Your Paystack dashboard is the record of money received.</p>
      <table className="w-full min-w-[640px] text-left text-sm text-ink">
        <thead className="text-xs text-subtle"><tr>{["Date", "Book", "Buyer", "Price", "You receive", "Status"].map(label => <th key={label} className="border-b border-ink/10 py-2 pr-4 font-medium">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => (
          <tr key={row.id} title={row.payment_reference} className="border-b border-ink/5">
            <td className="py-3 pr-4">{new Date(row.created_at).toLocaleDateString()}</td>
            <td className="py-3 pr-4">{row.books?.title}</td>
            <td className="py-3 pr-4">@{row.buyer}</td>
            <td className="py-3 pr-4">{money(row.amount_minor, row.currency)}</td>
            <td className="py-3 pr-4">{row.status === "completed" ? money(row.net_minor, row.currency) : "–"}</td>
            <td className="py-3">{row.status}{row.is_test && " (test)"}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}
