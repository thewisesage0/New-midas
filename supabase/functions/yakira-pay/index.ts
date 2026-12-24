import { createClient } from "npm:@supabase/supabase-js@2";

// Secrets (Supabase dashboard → Edge Functions → Secrets):
//   PAYSTACK_SECRET_KEY   sk_test_… while testing
//   PAYSTACK_ALLOW_LIVE   "true" only when real payments should start
//   SITE_URL              the approved public address, once there is one
// The same URL receives Paystack's webhook, so verify_jwt is off and each path authenticates itself.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const CURRENCIES = ["NGN", "USD"];

const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

function paystackMode() {
  const key = Deno.env.get("PAYSTACK_SECRET_KEY") ?? "";
  if (key.startsWith("sk_test_")) return "test";
  if (key.startsWith("sk_live_") && Deno.env.get("PAYSTACK_ALLOW_LIVE") === "true") return "live";
  return null;
}

async function paystack(path: string, body?: unknown) {
  const response = await fetch(`https://api.paystack.co${path}`, {
    method: body ? "POST" : "GET",
    headers: { Authorization: `Bearer ${Deno.env.get("PAYSTACK_SECRET_KEY")}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.status) throw new Error(`Paystack ${response.status}: ${result?.message ?? "no reply"}`);
  return result.data;
}

async function validSignature(raw: string, signature: string) {
  const secret = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!secret) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(raw)));
  const expected = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  if (expected.length !== signature.length) return false;
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected.charCodeAt(i) ^ signature.charCodeAt(i);
  return difference === 0;
}

/** Asks Paystack what really happened and records it. Safe to run any number of times. */
async function settle(admin: any, purchase: any) {
  if (purchase.status === "completed" || purchase.status === "refunded") return purchase.status;
  const tx = await paystack(`/transaction/verify/${encodeURIComponent(purchase.payment_reference)}`);
  if (tx.status === "failed") {
    const { error } = await admin.from("purchases").update({ status: "failed" }).eq("id", purchase.id).eq("status", "pending");
    if (error) throw error;
    return "failed";
  }
  if (tx.status !== "success") return purchase.status;
  // requested_amount is what we asked for; amount can be higher if the buyer covers Paystack's fee.
  const requested = Number(tx.requested_amount ?? tx.amount);
  if (requested !== Number(purchase.amount_minor) || Number(tx.amount) < Number(purchase.amount_minor)
    || tx.currency !== purchase.currency || (tx.domain === "test") !== purchase.is_test) {
    console.error("Payment does not match the purchase", purchase.payment_reference);
    return purchase.status;
  }
  const fee = Number(tx.fees) || 0;
  const { error } = await admin.from("purchases").update({
    status: "completed", completed_at: new Date().toISOString(), payment_transaction_id: String(tx.id),
    payment_fee_minor: fee, net_minor: Number(tx.amount) - fee,
  }).eq("id", purchase.id).in("status", ["pending", "failed"]);
  if (error) throw error;
  return "completed";
}

async function webhook(admin: any, req: Request) {
  const raw = await req.text();
  if (!await validSignature(raw, req.headers.get("x-paystack-signature") ?? "")) return respond({ error: "Bad signature" }, 401);
  const { event, data } = JSON.parse(raw);
  const reference = event === "charge.success" ? data?.reference : data?.transaction_reference;
  if (!reference) return respond({ received: true });
  const { data: purchase, error } = await admin.from("purchases").select("*").eq("payment_reference", reference).maybeSingle();
  if (error) throw error;
  if (!purchase) return respond({ received: true });
  if (event === "charge.success") await settle(admin, purchase);
  // A partial refund leaves the buyer with the book.
  if (event === "refund.processed" && Number(data.amount) >= Number(purchase.amount_minor)) {
    const { error: refundError } = await admin.from("purchases").update({ status: "refunded" }).eq("id", purchase.id);
    if (refundError) throw refundError;
  }
  return respond({ received: true });
}

function returnAddress(req: Request) {
  const site = (Deno.env.get("SITE_URL") ?? "").replace(/\/$/, "");
  const origin = req.headers.get("origin") ?? "";
  // Yakira's live addresses and previews of her branches; anything else returns to SITE_URL.
  const allowed = origin === site || origin === "http://localhost:5173"
    || origin === "https://yakirasprings.com" || origin === "https://yakira-springs-site.vercel.app"
    || /^https:\/\/new-midas-uucy[a-z0-9-]*-ascendify-s-projects\.vercel\.app$/.test(origin);
  const base = origin && allowed ? origin : site;
  return base ? `${base}/purchases` : null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "Method not allowed" }, 405);
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    if (req.headers.has("x-paystack-signature")) return await webhook(admin, req);

    const body = await req.json().catch(() => ({}));
    const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
    const user = token ? (await admin.auth.getUser(token)).data.user : null;
    const role = user ? (await admin.from("user_roles").select("role").eq("user_id", user.id).maybeSingle()).data?.role : null;
    const isAuthor = role === "author";
    const mode = paystackMode();
    // Test purchases only ever unlock anything for the author.
    const counts = (purchase: any) => !purchase.is_test || isAuthor;

    if (body.action === "status" || body.action === "checkout") {
      const { data: book } = await admin.from("books").select("id,title,price_minor,currency,is_for_sale,is_published").eq("id", body.bookId).maybeSingle();
      if (!book) return respond({ error: "Book not found." }, 404);
      const { data: file } = await admin.from("book_files").select("manuscript_path").eq("book_id", book.id).maybeSingle();
      const { data: mine } = user ? await admin.from("purchases").select("is_test").eq("user_id", user.id).eq("book_id", book.id).eq("status", "completed") : { data: [] };
      const owned = (mine ?? []).some(counts);
      const priced = Boolean(file && book.price_minor > 0 && CURRENCIES.includes(book.currency));
      const onSale = priced && book.is_published && book.is_for_sale;
      // While testing, only the author can pay (test cards are public), and the book needn't be on sale.
      const canBuy = mode === "live" ? onSale : mode === "test" && isAuthor && priced;

      if (body.action === "status") {
        return respond({ mode, owned, canBuy: canBuy && !owned, signInToBuy: !user && mode === "live" && onSale,
          price: canBuy || onSale ? { amount: book.price_minor, currency: book.currency } : null });
      }
      if (!user) return respond({ error: "Sign in to buy this book." }, 401);
      if (owned) return respond({ error: "You already own this book. Find it under My books." }, 409);
      if (!canBuy) return respond({ error: "This book can’t be bought yet." }, 409);
      const callback = returnAddress(req);
      if (!callback) return respond({ error: "Checkout isn’t set up for this address." }, 409);

      const reference = `ys_${crypto.randomUUID().replace(/-/g, "")}`;
      // Price and currency come from the database, never from the browser.
      const { error: insertError } = await admin.from("purchases").insert({
        user_id: user.id, book_id: book.id, amount_minor: book.price_minor, currency: book.currency,
        status: "pending", payment_reference: reference, is_test: mode === "test",
      });
      if (insertError) throw insertError;
      try {
        const started = await paystack("/transaction/initialize", {
          email: user.email, amount: book.price_minor, currency: book.currency, reference, callback_url: callback,
        });
        return respond({ url: started.authorization_url });
      } catch (error) {
        console.error(error);
        await admin.from("purchases").update({ status: "failed" }).eq("payment_reference", reference);
        return respond({ error: "The payment page could not be opened. You have not been charged." }, 502);
      }
    }

    if (!user) return respond({ error: "Please sign in." }, 401);

    if (body.action === "verify") {
      const { data: purchase } = await admin.from("purchases").select("*").eq("payment_reference", String(body.reference ?? "")).eq("user_id", user.id).maybeSingle();
      if (!purchase) return respond({ error: "Payment not found." }, 404);
      if (!mode) return respond({ status: purchase.status });
      return respond({ status: await settle(admin, purchase) });
    }

    if (body.action === "library") {
      const { data, error } = await admin.from("purchases").select("book_id,is_test,completed_at,books(title,slug)")
        .eq("user_id", user.id).eq("status", "completed").order("completed_at", { ascending: false });
      if (error) throw error;
      const seen = new Set();
      return respond({ books: (data ?? []).filter(counts).filter((row: any) => !seen.has(row.book_id) && seen.add(row.book_id))
        .map((row: any) => ({ bookId: row.book_id, title: row.books?.title, isTest: row.is_test })) });
    }

    if (body.action === "download") {
      const { data: mine } = await admin.from("purchases").select("is_test").eq("user_id", user.id).eq("book_id", body.bookId).eq("status", "completed");
      if (!isAuthor && !(mine ?? []).some(counts)) return respond({ error: "You haven’t bought this book." }, 403);
      const { data: file } = await admin.from("book_files").select("manuscript_path").eq("book_id", body.bookId).maybeSingle();
      if (!file) return respond({ error: "The file for this book is missing. Please contact Yakira." }, 404);
      const name = file.manuscript_path.split("/").pop().replace(/^\d+-/, "");
      const { data: signed, error } = await admin.storage.from("book-downloads").createSignedUrl(file.manuscript_path, 60, { download: name });
      if (error) throw error;
      return respond({ url: signed.signedUrl });
    }

    return respond({ error: "Unknown action" }, 400);
  } catch (error) {
    console.error(error);
    return respond({ error: "Something went wrong with the payment service." }, 500);
  }
});
