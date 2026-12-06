import { supabase } from "@/integrations/supabase/client";

/**
 * Free toy description from the local vision model on our own server (describe-toy).
 * Streams the answer; `onText` gets the text so far (for a live "Bamse skriver…" effect).
 */
export type ToyDescription = { title: string; description: string; category: string };

const downscale = (src: string, max = 512) =>
  new Promise<Blob>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#fff"; // transparent cut-outs → white
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error("Kunne ikke lese bildet"))), "image/jpeg", 0.85);
    };
    img.onerror = () => reject(new Error("Kunne ikke lese bildet"));
    img.src = src;
  });

/** Pull a readable description out of partial JSON while it streams. */
export function partialDescription(raw: string): string {
  const m = raw.match(/"description"\s*:\s*"((?:[^"\\]|\\.)*)/);
  return m ? m[1].replace(/\\n/g, " ").replace(/\\"/g, '"') : "";
}

export async function describeToy(imageSrc: string, onText?: (soFar: string) => void, signal?: AbortSignal): Promise<ToyDescription> {
  const photo = await downscale(imageSrc);
  const { data: { session } } = await supabase.auth.getSession();
  const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
  const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/describe-toy`, {
    method: "POST",
    headers: { "Content-Type": "image/jpeg", apikey: key, Authorization: `Bearer ${session?.access_token || key}` },
    body: await photo.arrayBuffer(),
    signal,
  });
  if (!resp.ok || !resp.body) {
    let msg = `Feil ${resp.status}`;
    try { msg = (await resp.json())?.error || msg; } catch { /* not json */ }
    throw new Error(msg);
  }
  const reader = resp.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  let text = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let nl: number;
    while ((nl = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line) continue;
      try {
        const j = JSON.parse(line);
        if (j.error) throw new Error(j.error);
        text += j.message?.content || "";
        onText?.(text);
      } catch (e) {
        if (e instanceof Error && !/JSON/.test(e.message)) throw e;
      }
    }
  }
  const m = text.match(/\{[\s\S]*\}/);
  if (!m) throw new Error("Fikk ikke noe svar");
  const r = JSON.parse(m[0]);
  if (!r.title || !r.description) throw new Error("Svaret manglet tittel eller beskrivelse");
  return { title: String(r.title).slice(0, 60), description: String(r.description), category: String(r.category || "") };
}
