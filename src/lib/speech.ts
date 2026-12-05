/**
 * "Bamse leser høyt" – reads short instructions aloud for children who
 * can't read yet. Uses the phone's built-in voice (free, works offline on iOS).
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
  if (!on) window.speechSynthesis?.cancel();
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

/** Speak `text` (replaces whatever is being said). No-op if switched off. */
export function say(text: string, opts: { force?: boolean } = {}) {
  if (!speechSupported() || !text) return;
  if (!opts.force && !isReadAloudOn()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "nb-NO";
  const v = norwegianVoice();
  if (v) u.voice = v;
  u.rate = 0.95; // a little slower for kids
  u.pitch = 1.1; // friendly
  synth.speak(u);
}

export const stopSpeaking = () => window.speechSynthesis?.cancel();
