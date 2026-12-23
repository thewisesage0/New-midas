/** supabase-js hides the body of a non-2xx function reply, so read the reason from it. */
export async function functionError(data: any, error: any, fallback: string): Promise<string | null> {
  if (data?.error) return String(data.error);
  if (!error) return null;
  try {
    const body = await error.context?.json();
    if (body?.error) return String(body.error);
  } catch {
    // Not JSON (for example a network failure): use the fallback.
  }
  return fallback;
}
