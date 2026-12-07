/**
 * Quiet background music: traditional children's melodies (public domain) played by a small
 * synthesizer in the browser. No audio files, works offline, no licences. Off by default.
 */

type Note = { f: number; beats: number };
type Song = { id: string; title: string; notes: string };
export type Instrument = "musicbox" | "chip" | "marimba";
export type Playlist = { id: string; title: string; hint: string; instrument: Instrument; bpm: number; songs: Song[] };

const SONGS: Record<string, Song> = {
  lam: { id: "lam", title: "Bæ, bæ, lille lam", notes: "C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2 C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2" },
  jakob: { id: "jakob", title: "Fader Jakob", notes: "C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 G4:0.5 A4:0.5 G4:0.5 F4:0.5 E4 C4 C4 G3 C4:2 C4 G3 C4:2" },
  lisa: { id: "lisa", title: "Lisa gikk til skolen", notes: "E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:4" },
  petter: { id: "petter", title: "Lille Petter Edderkopp", notes: "G3:0.5 C4 C4:0.5 C4 D4:0.5 E4:1.5 E4:0.5 E4 D4:0.5 C4 D4:0.5 E4 C4:2 R E4:1.5 E4:0.5 F4 G4:2 G4:1.5 F4:0.5 E4 F4 G4 E4:2 R C4:1.5 C4:0.5 D4 E4:2 E4:1.5 D4:0.5 C4 D4 E4 C4:2 G3 G3:0.5 C4 C4:0.5 C4 D4:0.5 E4:1.5 E4:0.5 E4 D4:0.5 C4 D4:0.5 E4 C4:3" },
  gard: { id: "gard", title: "Per Olsen hadde en gård", notes: "G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:3 D4 G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:3" },
  vugge: { id: "vugge", title: "Vuggesang", notes: "E4:0.5 E4:0.5 G4:2 E4:0.5 E4:0.5 G4:2 E4:0.5 G4:0.5 C5 B4:1.5 A4:0.5 A4 G4 D4:0.5 E4:0.5 F4 D4 D4:0.5 E4:0.5 F4:2 D4:0.5 F4:0.5 B4:0.5 A4:0.5 G4 B4 C5:3" },
  glede: { id: "glede", title: "Gledessang", notes: "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:0.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:0.5 C4:2" },
};

export const PLAYLISTS: Playlist[] = [
  { id: "spilledase", title: "Spilledåse", hint: "Rolig og drømmende", instrument: "musicbox", bpm: 84, songs: [SONGS.lam, SONGS.vugge, SONGS.glede, SONGS.jakob] },
  { id: "arkade", title: "Arkade", hint: "Som et gammelt TV-spill", instrument: "chip", bpm: 128, songs: [SONGS.lisa, SONGS.gard, SONGS.petter, SONGS.jakob] },
  { id: "lekeplass", title: "Lekeplass", hint: "Glad xylofon", instrument: "marimba", bpm: 108, songs: [SONGS.jakob, SONGS.lisa, SONGS.lam, SONGS.gard, SONGS.petter] },
];

const NOTE_INDEX: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = (name: string) => {
  const m = name.match(/^([A-G])(#?)(\d)$/);
  if (!m) return 0;
  const midi = 12 * (Number(m[3]) + 1) + NOTE_INDEX[m[1]] + (m[2] ? 1 : 0);
  return 440 * Math.pow(2, (midi - 69) / 12);
};
const parse = (s: string): Note[] => s.trim().split(/\s+/).map((t) => {
  const [n, b] = t.split(":");
  return { f: n === "R" ? 0 : freq(n), beats: b ? Number(b) : 1 };
});
// Soft bass under the melody: F/A → F, G/B/D → G, otherwise C.
const bassFor = (f: number) => {
  const pc = Math.round(12 * Math.log2(f / 261.63)) % 12;
  const p = (pc + 12) % 12;
  if (p === 5 || p === 9) return freq("F2");
  if (p === 7 || p === 11 || p === 2) return freq("G2");
  return freq("C3");
};

// ---- Settings ----
const KEY = "lekebytte-music";
type Settings = { on: boolean; playlist: string; volume: number };
const load = (): Settings => {
  try { return { on: false, playlist: "spilledase", volume: 0.35, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; }
  catch { return { on: false, playlist: "spilledase", volume: 0.35 }; }
};
let settings = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ } };

// ---- State + events ----
const EVENT = "lekebytte:music";
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let echo: GainNode | null = null;
let timer: number | null = null;
let playing = false;
let ducked = false;
let songIdx = 0;
let noteIdx = 0;
let nextTime = 0;
let beatInBar = 0;
let notes: Note[] = [];

const emit = () => window.dispatchEvent(new Event(EVENT));
export const onMusicChange = (cb: () => void) => { window.addEventListener(EVENT, cb); return () => window.removeEventListener(EVENT, cb); };
export const getMusic = () => {
  const pl = PLAYLISTS.find((p) => p.id === settings.playlist) || PLAYLISTS[0];
  return { ...settings, playing, playlistInfo: pl, song: pl.songs[songIdx % pl.songs.length] };
};

const MAX = 0.16; // even full volume stays quiet under the app
const level = () => (ducked ? 0.25 : 1) * settings.volume * MAX;

function ensureCtx() {
  if (ctx) return ctx;
  const AC = window.AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  const soft = ctx.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 3800;
  master.connect(soft).connect(ctx.destination);
  // A little echo makes the music box shimmer.
  const delay = ctx.createDelay();
  delay.delayTime.value = 0.28;
  echo = ctx.createGain();
  echo.gain.value = 0.22;
  echo.connect(delay);
  delay.connect(echo);
  delay.connect(master);
  return ctx;
}

function voice(f: number, t: number, dur: number, inst: Instrument, vol = 1) {
  if (!ctx || !master || !f) return;
  const g = ctx.createGain();
  g.connect(master);
  if (inst === "musicbox" && echo) g.connect(echo);
  const osc = (type: OscillatorType, freqMul: number, amount: number) => {
    const o = ctx!.createOscillator();
    const og = ctx!.createGain();
    o.type = type;
    o.frequency.value = f * freqMul;
    og.gain.value = amount;
    o.connect(og).connect(g);
    o.start(t);
    o.stop(t + Math.max(dur, 1.4) + 0.1);
  };
  const peak = 0.5 * vol;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.008);
  if (inst === "musicbox") {
    osc("sine", 2, 0.6); osc("sine", 4, 0.12); osc("triangle", 1, 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  } else if (inst === "marimba") {
    osc("sine", 1, 0.8); osc("sine", 4, 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  } else {
    osc("square", 1, 0.22);
    g.gain.setValueAtTime(peak, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.95);
  }
}

function loadSong() {
  const pl = getMusic().playlistInfo;
  notes = parse(pl.songs[songIdx % pl.songs.length].notes);
  noteIdx = 0;
  beatInBar = 0;
}

function tick() {
  if (!ctx || !playing) return;
  const pl = getMusic().playlistInfo;
  const spb = 60 / pl.bpm;
  while (nextTime < ctx.currentTime + 0.5) {
    if (noteIdx >= notes.length) {
      // Pause between songs, then the next one.
      nextTime += spb * 2;
      songIdx = (songIdx + 1) % pl.songs.length;
      loadSong();
      emit();
      continue;
    }
    const n = notes[noteIdx++];
    const dur = n.beats * spb;
    voice(n.f, nextTime, dur, pl.instrument);
    // Bass on every second beat.
    if (n.f && beatInBar % 2 === 0) voice(bassFor(n.f), nextTime, spb * 2, pl.instrument === "chip" ? "chip" : "marimba", 0.45);
    beatInBar += n.beats;
    nextTime += dur;
  }
}

function setLevel(ramp = 0.6) {
  if (!ctx || !master) return;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(playing ? level() : 0, ctx.currentTime, ramp / 3);
}

/** Start playing (must be called from a tap the first time, browsers block sound before that). */
export function startMusic() {
  const c = ensureCtx();
  if (!c) return;
  void c.resume();
  if (!playing) {
    playing = true;
    loadSong();
    nextTime = c.currentTime + 0.15;
    timer = window.setInterval(tick, 120);
    tick();
  }
  setLevel();
  emit();
}

export function stopMusic() {
  playing = false;
  setLevel(0.3);
  if (timer) window.clearInterval(timer);
  timer = null;
  emit();
}

export function setMusicOn(on: boolean) {
  settings = { ...settings, on };
  save();
  if (on) startMusic(); else stopMusic();
}

export function setPlaylist(id: string) {
  if (id === settings.playlist) return;
  settings = { ...settings, playlist: id };
  save();
  songIdx = 0;
  if (playing && ctx) {
    loadSong();
    nextTime = ctx.currentTime + 0.25;
  }
  emit();
}

export function nextSong() {
  const pl = getMusic().playlistInfo;
  songIdx = (songIdx + 1) % pl.songs.length;
  if (playing && ctx) {
    loadSong();
    nextTime = ctx.currentTime + 0.2;
  }
  emit();
}

export function setMusicVolume(v: number) {
  settings = { ...settings, volume: Math.min(1, Math.max(0.05, v)) };
  save();
  setLevel(0.2);
  emit();
}

/** Lower the music while Bamse speaks. */
export function duckMusic(on: boolean) {
  if (ducked === on) return;
  ducked = on;
  setLevel(on ? 0.15 : 0.8);
}

/** If music was left on, start it on the first tap (browsers need a gesture), and pause in the background. */
export function initMusic() {
  if (typeof window === "undefined") return;
  const first = () => {
    if (settings.on && !playing) startMusic();
  };
  window.addEventListener("pointerdown", first, { once: true });
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (playing) void ctx.resume();
  });
}
