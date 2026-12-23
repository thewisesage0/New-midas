import { supabase } from "@/lib/supabase";
import { functionError } from "@/lib/function-error";

export async function pay<T = any>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("yakira-pay", { body });
  if (error || data?.error) throw new Error((await functionError(data, error, "The payment service could not be reached.")) ?? "The payment service could not be reached.");
  return data as T;
}

export const money = (minor: number, currency: string) =>
  new Intl.NumberFormat("en", { style: "currency", currency }).format(minor / 100);

export async function downloadBook(bookId: string) {
  const { url } = await pay<{ url: string }>({ action: "download", bookId });
  window.location.assign(url);
}
