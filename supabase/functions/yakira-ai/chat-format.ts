const MAX_BATCH = 5;
const MAX_BATCH_CHARS = 4000;

export type Incoming = { text: string; replyTo: string };
export type Bubble = { text: string; replyTo: number | null };
export type Reaction = { to: number; emoji: string };

const quote = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 160) : "";
const withQuote = (text: string, replyTo: string) => replyTo ? `(replying to "${replyTo}") ${text}` : text;

/** The reader's new messages. `message` is the old single-message form. */
export function readTurn(body: any): Incoming[] | null {
  const list = Array.isArray(body?.messages) ? body.messages : [{ text: body?.message }];
  const turn = list.map((item: any) => ({
    text: typeof item?.text === "string" ? item.text.trim() : "",
    replyTo: quote(item?.replyTo),
  }));
  const total = turn.reduce((sum: number, item: Incoming) => sum + item.text.length, 0);
  if (!turn.length || turn.length > MAX_BATCH || total > MAX_BATCH_CHARS) return null;
  if (turn.some((item: Incoming) => !item.text || item.text.length > 2000)) return null;
  return turn;
}

export const turnText = (turn: Incoming[]) =>
  turn.map((item, i) => `[${i + 1}] ${withQuote(item.text, item.replyTo)}`).join("\n");

export function cleanHistory(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.slice(-16)
    .filter((item: any) => item && (item.role === "user" || item.role === "assistant") &&
      typeof item.content === "string" && item.content.trim().length > 0)
    .map((item: any) => ({ role: item.role, content: withQuote(item.content.trim().slice(0, 2400), quote(item.replyTo)) }));
}

export const CHAT_STYLE = [
  "This is a phone chat, like WhatsApp. The reader's new messages are numbered [1], [2] and so on; answer them together. Never write those numbers in your text.",
  "Reply in JSON with `messages` (1 to 3 short chat bubbles, usually 1 or 2) and `reaction`.",
  "In a bubble, set replyTo to the number of the message you are quoting only when that helps, such as when they asked several things; otherwise null.",
  "Set reaction to one emoji on one of their messages when it feels natural, otherwise null.",
  "Use emojis in your text only when they suit your personality and the mood.",
].join(" ");

const nullable = (schema: unknown) => ({ anyOf: [schema, { type: "null" }] });
const object = (properties: Record<string, unknown>) =>
  ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });

export const REPLY_FORMAT = {
  type: "json_schema",
  name: "chat_reply",
  strict: true,
  schema: object({
    messages: { type: "array", items: object({ text: { type: "string" }, replyTo: nullable({ type: "integer" }) }) },
    reaction: nullable(object({ to: { type: "integer" }, emoji: { type: "string" } })),
  }),
};

/** Reads the model's answer. Plain text becomes one bubble; cut-off JSON gives none, so the reader can retry. */
export function parseReply(output: string, count: number): { messages: Bubble[]; reaction: Reaction | null } {
  const raw = output.trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
  let data: any = null;
  try { data = JSON.parse(raw); } catch { /* handled below */ }
  if (!data || !Array.isArray(data.messages)) {
    return { messages: raw && !raw.startsWith("{") ? [{ text: raw, replyTo: null }] : [], reaction: null };
  }
  const numbered = (n: unknown) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= count;
  const messages = data.messages
    .map((item: any) => ({
      text: typeof item?.text === "string" ? item.text.trim().slice(0, 1500) : "",
      replyTo: numbered(item?.replyTo) ? item.replyTo : null,
    }))
    .filter((item: Bubble) => item.text)
    .slice(0, 4);
  const emoji = typeof data.reaction?.emoji === "string" ? data.reaction.emoji.trim() : "";
  const reaction = numbered(data.reaction?.to) && emoji.length <= 8 && /\p{Extended_Pictographic}/u.test(emoji)
    ? { to: data.reaction.to, emoji } : null;
  return { messages, reaction };
}
