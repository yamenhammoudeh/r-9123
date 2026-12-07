import { duckMusic } from "@/lib/bgMusic";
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

// Which voice reads aloud: natural Norwegian voices on our server (Piper), or the phone's own.
// nvcc has 10 speakers from Språkbanken; K = kvinne, M = mann, then the region.
export type VoiceId = string;
type VoiceOption = { id: VoiceId; label: string; hint: string; group: "Dame" | "Mann" | "Annet"; model?: string; speaker?: number };
const NVCC = "no_NO-nvcc-medium";
export const VOICE_OPTIONS: VoiceOption[] = [
  { id: "nvcc:3", label: "Kari", hint: "Østlandet", group: "Dame", model: NVCC, speaker: 3 },
  { id: "nvcc:1", label: "Siri", hint: "Sørvestlandet", group: "Dame", model: NVCC, speaker: 1 },
  { id: "nvcc:9", label: "Ingrid", hint: "Vestlandet", group: "Dame", model: NVCC, speaker: 9 },
  { id: "nvcc:8", label: "Marit", hint: "Trøndelag", group: "Dame", model: NVCC, speaker: 8 },
  { id: "nvcc:0", label: "Hanne", hint: "Nord-Norge", group: "Dame", model: NVCC, speaker: 0 },
  { id: "talesyntese", label: "Bamse", hint: "Klar og rolig", group: "Mann", model: "no_NO-talesyntese-medium" },
  { id: "nvcc:6", label: "Ola", hint: "Østlandet", group: "Mann", model: NVCC, speaker: 6 },
  { id: "nvcc:5", label: "Lars", hint: "Sørvestlandet", group: "Mann", model: NVCC, speaker: 5 },
  { id: "phone", label: "Telefonens stemme", hint: "Virker uten nett", group: "Annet" },
];
const LEGACY: Record<string, VoiceId> = { "no_NO-talesyntese-medium": "talesyntese", "no_NO-nvcc-medium": "nvcc:0" };
const VOICE_KEY = "lekebytte-voice";
export function getVoice(): VoiceId {
  try {
    let v = localStorage.getItem(VOICE_KEY) || "";
    v = LEGACY[v] || v;
    if (VOICE_OPTIONS.some((o) => o.id === v)) return v;
  } catch { /* ignore */ }
  return "talesyntese";
}
export function setVoice(v: VoiceId) {
  try { localStorage.setItem(VOICE_KEY, v); } catch { /* ignore */ }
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
  const v = getVoice();
  const opt = VOICE_OPTIONS.find((o) => o.id === v);
  if (!opt?.model) return null;
  const cacheKey = v + "|" + text;
  const hit = audioCache.get(cacheKey);
  if (hit) return hit;
  if (Date.now() - serverDown < 60_000) return null;
  try {
    const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
    const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/speak`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ text, voice: opt.model, ...(opt.speaker != null ? { speaker_id: opt.speaker } : {}) }),
      signal: AbortSignal.timeout(6000),
    });
    if (!resp.ok) throw new Error(String(resp.status));
    const url = URL.createObjectURL(await resp.blob());
    if (audioCache.size > 60) {
      const [oldText, oldUrl] = audioCache.entries().next().value as [string, string];
      URL.revokeObjectURL(oldUrl);
      audioCache.delete(oldText);
    }
    audioCache.set(cacheKey, url);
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
  u.onend = () => duckMusic(false);
  u.onerror = () => duckMusic(false);
  duckMusic(true);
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
    duckMusic(true);
    a.onended = () => duckMusic(false);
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
  duckMusic(false);
}
