import { useEffect, useState, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { supabase } from "@/lib/supabase";

const db = supabase as any;

/** The PDF or ePub that buyers download. Saved as soon as it's chosen. */
export function SaleFile({ bookId, userId }: { bookId: string; userId: string }) {
  const [path, setPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setPath(null); setMessage("");
    void db.from("book_files").select("manuscript_path").eq("book_id", bookId).maybeSingle()
      .then(({ data }: any) => setPath(data?.manuscript_path ?? null));
  }, [bookId]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const extension = file.name.toLowerCase().match(/\.(pdf|epub)$/)?.[1];
    if (!extension) { setMessage("Choose a PDF or ePub file."); return; }
    if (file.size > 50 * 1024 * 1024) { setMessage("The file must be 50 MB or smaller."); return; }
    setBusy(true); setMessage("Uploading…");
    const next = `${userId}/${bookId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
    const bucket = db.storage.from("book-downloads");
    const { error: uploadError } = await bucket.upload(next, file, { contentType: extension === "pdf" ? "application/pdf" : "application/epub+zip" });
    if (uploadError) { setMessage("The file did not upload: " + uploadError.message); setBusy(false); return; }
    const { error: saveError } = await db.from("book_files").upsert({ book_id: bookId, manuscript_path: next }, { onConflict: "book_id" });
    if (saveError) { await bucket.remove([next]); setMessage("The file was not saved: " + saveError.message); }
    else {
      if (path) await bucket.remove([path]);
      setPath(next); setMessage("Saved. Buyers will receive this file.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-4 rounded-xl border border-brand/25 bg-brand/[0.04] p-4">
      <p className="text-[11px] uppercase tracking-widest text-brand">File buyers download</p>
      <label className="mt-3 flex cursor-pointer items-center gap-3 text-sm text-ink"><Upload size={16} className="text-brand" />
        <span>{path ? `Replace ${path.split("/").pop()?.replace(/^\d+-/, "")}` : "Choose the finished PDF or ePub"}</span>
        <input type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" onChange={upload} disabled={busy} className="sr-only" />
      </label>
      <p className="mt-2 text-[11px] text-subtle">{message || "Private. Only paying readers can download it. Up to 50 MB."}</p>
    </div>
  );
}
