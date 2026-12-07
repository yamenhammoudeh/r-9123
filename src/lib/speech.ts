/**
 * "Bamse leser høyt" – reads short instructions aloud for children who
 * can't read yet. Uses a natural Norwegian voice from our own server (Piper, free),
 * and the phone's built-in voice when offline.
 */
const KEY = "lekebytte-read-aloud";
const EVENT = "lekebytte:read-aloud";

export const speechSupported = () => typeof window !== "undefined" && "speechSynthesis" in window;

export function isReadAloudOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "0"; // on by default
  } catch {
    return true;
  }
}

export function setReadAloud(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
  if (!on) stopSpeaking();
  window.dispatchEvent(new Event(EVENT));
}

export function onReadAloudChange(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

let voice: SpeechSynthesisVoice | null | undefined;
function norwegianVoice() {
  if (voice !== undefined) return voice;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null; // not loaded yet; try again next time
  voice = voices.find((v) => /^(nb|no|nn)(-|_|$)/i.test(v.lang)) || null;
  return voice;
}

// ---- Natural voice from our own server (Piper, free) with the phone's voice as fallback ----
const audioCache = new Map<string, string>(); // text -> object URL
let current: HTMLAudioElement | null = null;
let ticket = 0;
let serverDown = 0; // timestamp of last failure; retry after a minute

async function serverVoice(text: string): Promise<string | null> {
  const hit = audioCache.get(text);
  if (hit) return hit;
  if (Date.now() - serverDown < 60_000) return null;
  try {
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) throw new Error(String(resp.status));
    const url = URL.createObjectURL(await resp.blob());
    if (audioCache.size > 60) {
      const [oldText, oldUrl] = audioCache.entries().next().value as [string, string];
      URL.revokeObjectURL(oldUrl);
      audioCache.delete(oldText);
    }
    audioCache.set(text, url);
    return url;
  } catch {
    serverDown = Date.now();
    return null;
  }
}

function robotVoice(text: string) {
  if (!speechSupported()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "nb-NO";
  const v = norwegianVoice();
  if (v) u.voice = v;
  u.rate = 0.95;
  u.pitch = 1.05;
  synth.speak(u);
}

/** Speak `text` (replaces whatever is being said). No-op if switched off. */
export function say(text: string, opts: { force?: boolean } = {}) {
  if (!text) return;
  if (!opts.force && !isReadAloudOn()) return;
  stopSpeaking();
  const mine = ++ticket;
  serverVoice(text).then((url) => {
    if (mine !== ticket) return; // something newer was said meanwhile
    if (!url) return robotVoice(text);
    const a = new Audio(url);
    current = a;
    a.play().catch(() => {
      if (mine === ticket) robotVoice(text);
    });
  });
}

/** Warm the cache so the first tap speaks instantly. */
export function preloadSpeech(text: string) {
  if (text && isReadAloudOn()) void serverVoice(text);
}

export function stopSpeaking() {
  ticket++;
  if (current) {
    current.pause();
    current = null;
  }
  if (speechSupported()) window.speechSynthesis.cancel();
}
