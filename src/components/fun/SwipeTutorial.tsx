import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Heart, X } from "lucide-react";
import { Icon3D } from "./Icon3D";
import { say } from "@/lib/speech";

const KEY = "lekebytte-swipe-tutorial-v1";
export const swipeTutorialSeen = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return true;
  }
};

const LINES = [
  "Liker du leken? Dra den til høyre!",
  "Liker du den ikke? Dra den til venstre!",
];

/** First-time overlay on the swipe screen: a hand shows right = like, left = no. Read aloud for small kids. */
export function SwipeTutorial({ onDone }: { onDone?: () => void }) {
  const [open, setOpen] = useState(() => !swipeTutorialSeen());
  const [phase, setPhase] = useState(0); // 0 = right, 1 = left
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    say(LINES[phase]);
    const t = setTimeout(() => setPhase((p) => (p + 1) % 2), 3200);
    return () => clearTimeout(t);
  }, [open, phase]);

  const close = () => {
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
    say("Supert! Nå kan du sveipe.");
    onDone?.();
  };

  const right = phase === 0;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-40 flex flex-col items-center justify-center overflow-hidden rounded-[14px] bg-black/75 px-6 text-center text-white backdrop-blur-[2px]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
          role="dialog"
          aria-label="Slik sveiper du"
        >
          {/* Targets */}
          <div className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-between px-4" aria-hidden="true">
            <motion.span
              animate={{ scale: !right ? 1.15 : 0.9, opacity: !right ? 1 : 0.35 }}
              className="grid h-20 w-20 place-items-center rounded-full border-4 border-[#FF4D6D] text-[#FF4D6D]"
            >
              <X className="h-10 w-10" strokeWidth={3.5} />
            </motion.span>
            <motion.span
              animate={{ scale: right ? 1.15 : 0.9, opacity: right ? 1 : 0.35 }}
              className="grid h-20 w-20 place-items-center rounded-full border-4 border-[#21D07C] text-[#21D07C]"
            >
              <Heart className="h-10 w-10 fill-current" />
            </motion.span>
          </div>

          {/* Mini card + hand moving */}
          <motion.div
            key={phase}
            className="relative mb-8 grid h-40 w-28 place-items-center rounded-2xl bg-white shadow-2xl"
            initial={{ x: 0, rotate: 0 }}
            animate={reduce ? { x: right ? 60 : -60 } : { x: [0, right ? 90 : -90, 0], rotate: [0, right ? 14 : -14, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 0.4, ease: "easeInOut" }}
            aria-hidden="true"
          >
            <Icon3D name="teddy" size={70} />
            <span className="absolute -bottom-7 left-1/2 -ml-6">
              <Icon3D name="wave" size={48} className="rotate-[-20deg]" />
            </span>
          </motion.div>

          <motion.p key={`t${phase}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="text-[26px] font-extrabold leading-tight">
            {LINES[phase]}
          </motion.p>
          <p className="mt-2 flex items-center gap-2 text-lg font-bold" style={{ color: right ? "#21D07C" : "#FF4D6D" }}>
            {right ? (
              <>
                <Heart className="h-5 w-5 fill-current" /> = Liker
              </>
            ) : (
              <>
                <X className="h-5 w-5" strokeWidth={3} /> = Nei takk
              </>
            )}
          </p>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              close();
            }}
            className="mt-8 h-14 rounded-full bg-white px-8 text-lg font-extrabold text-black shadow-xl active:scale-95"
          >
            <span className="inline-flex items-center gap-2">Jeg skjønner! <Icon3D name="thumbsup" size={28} /></span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
