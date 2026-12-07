export type OrderItem = { id: string; title: string; price: number; image?: string };
export type OrderData = { items: OrderItem[]; shipping: number; total: number; delivery: "ship" | "pickup"; address?: string };
const RE = /\n?\[\[ORDER:(.+?)\]\]\s*$/s;
const RE_REPLY = /^\[\[ORDER_(OK|NO|CANCEL):([\w-]+)\]\]\s*/;
export const encodeOrder = (text: string, o: OrderData) => `${text}\n[[ORDER:${btoa(unescape(encodeURIComponent(JSON.stringify(o))))}]]`;
export const parseOrder = (content: string): { text: string; order: OrderData | null } => {
  const m = content.match(RE);
  if (!m) return { text: content, order: null };
  try { return { text: content.replace(RE, ""), order: JSON.parse(decodeURIComponent(escape(atob(m[1])))) }; }
  catch { return { text: content.replace(RE, ""), order: null }; }
};
export const encodeReply = (ok: boolean, msgId: string, text: string) => `[[ORDER_${ok ? "OK" : "NO"}:${msgId}]] ${text}`;
/** The buyer withdraws their own purchase request. */
export const encodeCancel = (msgId: string, text: string) => `[[ORDER_CANCEL:${msgId}]] ${text}`;
export const parseReply = (content: string) => {
  const m = content.match(RE_REPLY);
  return m ? { ok: m[1] === "OK", cancelled: m[1] === "CANCEL", msgId: m[2], text: content.replace(RE_REPLY, "") } : null;
};
export const cleanMessage = (content: string) => {
  const r = parseReply(content); if (r) return (r.ok ? "✅ " : r.cancelled ? "🚫 " : "❌ ") + r.text;
  const { text, order } = parseOrder(content); return order ? "🛍️ " + text : text;
};
