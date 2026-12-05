import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Mascot } from "./Mascot";
import { Confetti } from "./Confetti";
import { Icon3D, type Icon3DName } from "./Icon3D";
import { playArcadeStartSound } from "@/lib/soundEffects";

const KEY = "lekebytte-intro-seen-v1";
const EVENT = "lekebytte:show-intro";

export const hasSeenIntro = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};
/** Open the intro again (e.g. from the help page). */
export const showIntroAgain = () => window.dispatchEvent(new Event(EVENT));

const FLOATING: Icon3DName[] = ["rocket", "train", "dino", "palette", "kite", "car"];

function OrbitToys() {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto h-64 w-64">
      {FLOATING.map((e, i) => {
        const angle = (i / FLOATING.length) * Math.PI * 2;
        const x = Math.cos(angle) * 108;
        const y = Math.sin(angle) * 108;
        return (
          <motion.span
            key={e}
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 grid h-14 w-14 place-items-center rounded-2xl bg-card shadow-md"
            style={{ marginLeft: -28, marginTop: -28 }}
            initial={{ x: 0, y: 0, scale: 0 }}
            animate={reduce ? { x, y, scale: 1 } : { x, y: [y, y - 8, y], scale: 1 }}
            transition={{ delay: 0.1 * i, duration: 0.6, y: { duration: 2 + i * 0.2, repeat: Infinity, ease: "easeInOut" } }}
          >
            <Icon3D name={e} size={38} />
          </motion.span>
        );
      })}
      <div className="absolute inset-0 grid place-items-center">
        <Mascot size={150} mood="wave" />
      </div>
    </div>
  );
}

function PhotoScene() {
  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center">
      <motion.div
        className="relative h-56 w-36 rounded-[28px] border-[6px] border-foreground bg-[hsl(var(--sky-soft))] shadow-xl"
        initial={{ rotate: -8, y: 20, opacity: 0 }}
        animate={{ rotate: -4, y: 0, opacity: 1 }}
      >
        <div className="absolute inset-3 grid place-items-center rounded-2xl border-2 border-dashed border-primary/60">
          <motion.span animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 1.6, repeat: Infinity }}><Icon3D name="teddy" size={84} /></motion.span>
        </div>
        <motion.div
          className="absolute inset-0 rounded-[22px] bg-white"
          animate={{ opacity: [0, 0, 0.9, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, times: [0, 0.6, 0.65, 0.8] }}
        />
        <div className="absolute -bottom-4 left-1/2 h-10 w-10 -ml-5 rounded-full border-4 border-card bg-primary shadow" />
      </motion.div>
      <motion.span
        aria-hidden="true"
        className="absolute right-4 top-6 rounded-full bg-secondary px-3 py-1.5 text-sm font-extrabold shadow-md"
        animate={{ rotate: [-6, 6, -6] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <span className="inline-flex items-center gap-1">AI skriver for deg <Icon3D name="sparkles" size={18} /></span>
      </motion.span>
    </div>
  );
}

function FindScene() {
  const cards: Icon3DName[] = ["train", "dino", "palette"];
  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center">
      {cards.map((c, i) => (
        <motion.div
          key={c}
          className="absolute grid h-44 w-32 place-items-center rounded-[24px] bg-card shadow-xl ring-1 ring-border"
          initial={{ rotate: 0, x: 0, opacity: 0 }}
          animate={{ rotate: (i - 1) * 14, x: (i - 1) * 56, opacity: 1 }}
          transition={{ delay: 0.15 * i, type: "spring", stiffness: 160, damping: 14 }}
        >
          <Icon3D name={c} size={76} />
        </motion.div>
      ))}
      <motion.span
        aria-hidden="true"
        className="absolute bottom-2 right-6"
        animate={{ scale: [1, 1.25, 1] }}
        transition={{ duration: 1.2, repeat: Infinity }}
      >
        <Icon3D name="heart" size={64} />
      </motion.span>
    </div>
  );
}

function SwapScene() {
  const reduce = useReducedMotion();
  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center">
      <div className="absolute h-52 w-52 rounded-full bg-secondary/50" />
      <motion.span
        aria-hidden="true"
        className="absolute grid h-20 w-20 place-items-center rounded-3xl bg-card shadow-lg"
        animate={reduce ? { x: -70 } : { x: [-70, 70, -70], y: [0, -40, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <Icon3D name="teddy" size={56} />
      </motion.span>
      <motion.span
        aria-hidden="true"
        className="absolute grid h-20 w-20 place-items-center rounded-3xl bg-card shadow-lg"
        animate={reduce ? { x: 70 } : { x: [70, -70, 70], y: [0, 40, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
      >
        <Icon3D name="train" size={56} />
      </motion.span>
      <span className="relative grid h-16 w-16 place-items-center rounded-full bg-card shadow-lg"><Icon3D name="swap" size={44} /></span>
    </div>
  );
}

function ReadyScene() {
  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center">
      <div className="absolute h-56 w-56 rounded-full bg-[hsl(var(--sky-soft))]" />
      <Mascot size={170} mood="wink" />
    </div>
  );
}

const SLIDES = [
  { scene: OrbitToys, tint: "bg-[hsl(var(--sun-soft))]", title: "Hei! Jeg er Bamse", text: "I Lekebytte bytter barn leker med andre familier i nærheten. Gammel leke ut – ny leke inn!" },
  { scene: PhotoScene, tint: "bg-[hsl(var(--sky-soft))]", title: "1. Ta bilde av en leke", text: "Bare knips! AI skriver navn og beskrivelse, og kan fjerne bakgrunnen." },
  { scene: FindScene, tint: "bg-[hsl(var(--peach-soft))]", title: "2. Finn noe du liker", text: "Bla blant leker i nærheten. Trykk på hjertet for å lagre det du drømmer om." },
  { scene: SwapScene, tint: "bg-[hsl(var(--sun-soft))]", title: "3. Trykk «Bytt»", text: "Velg en av dine leker å gi. Når den andre sier ja, avtaler dere et trygt sted å møtes." },
  { scene: ReadyScene, tint: "bg-[hsl(var(--sky-soft))]", title: "Klar? La oss bytte!", text: "Det er gratis og helt enkelt. Bamse hjelper deg på veien." },
];

/** First-time, full-screen animated intro ("how it works for dummies"). */
export function FirstRunIntro({ onStartTour }: { onStartTour?: () => void }) {
  const [open, setOpen] = useState(() => !hasSeenIntro());
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);

  useEffect(() => {
    const show = () => {
      setI(0);
      setOpen(true);
    };
    window.addEventListener(EVENT, show);
    return () => window.removeEventListener(EVENT, show);
  }, []);

  const finish = (tour: boolean) => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    try {
      playArcadeStartSound();
    } catch {
      /* sound is optional */
    }
    setOpen(false);
    if (tour) onStartTour?.();
  };
  const go = (n: number) => {
    if (n < 0 || n >= SLIDES.length) return;
    setDir(n > i ? 1 : -1);
    setI(n);
  };

  const last = i === SLIDES.length - 1;
  const S = SLIDES[i];
  const Scene = S.scene;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[100] flex flex-col bg-background"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label="Velkommen til Lekebytte"
        >
          {last && <Confetti pieces={50} />}
          <div className="flex items-center justify-between px-4 pt-3">
            <div className="flex gap-1.5" aria-label={`Side ${i + 1} av ${SLIDES.length}`}>
              {SLIDES.map((_, n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`Gå til side ${n + 1}`}
                  onClick={() => go(n)}
                  className="grid h-11 w-6 place-items-center"
                >
                  <span className={`block h-2.5 rounded-full transition-all ${n === i ? "w-6 bg-primary" : "w-2.5 bg-border"}`} />
                </button>
              ))}
            </div>
            {!last && (
              <button type="button" onClick={() => finish(false)} className="min-h-11 rounded-full px-4 text-sm font-bold text-muted-foreground">
                Hopp over
              </button>
            )}
          </div>

          <div className="relative flex-1 overflow-hidden">
            <AnimatePresence mode="wait" custom={dir}>
              <motion.div
                key={i}
                custom={dir}
                className="absolute inset-0 flex flex-col items-center justify-center gap-6 px-6 text-center"
                initial={{ x: dir * 80, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: dir * -80, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.4}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -60) go(i + 1);
                  else if (info.offset.x > 60) go(i - 1);
                }}
              >
                <div className={`relative rounded-[40px] p-4 ${S.tint}`}>
                  <Scene />
                </div>
                <div className="max-w-sm space-y-2">
                  <h2 className="text-[28px] font-extrabold leading-tight">{S.title}</h2>
                  <p className="text-base leading-relaxed text-muted-foreground">{S.text}</p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="grid gap-2 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-2">
            {last ? (
              <>
                <Button onClick={() => finish(false)} className="h-14 rounded-full text-lg font-extrabold shadow-lg">
                  Kom i gang <Icon3D name="rocket" size={26} className="ml-2" />
                </Button>
                <Button variant="outline" onClick={() => finish(true)} className="h-14 rounded-full border-2 text-base font-bold">
                  Vis meg rundt i appen
                </Button>
              </>
            ) : (
              <Button onClick={() => go(i + 1)} className="h-14 rounded-full text-lg font-extrabold shadow-lg">
                Neste →
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
