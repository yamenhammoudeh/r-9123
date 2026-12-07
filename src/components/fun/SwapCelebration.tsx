import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeftRight } from "lucide-react";
import { Mascot } from "./Mascot";
import { Confetti } from "./Confetti";
import { Icon3D } from "./Icon3D";
import { useEffect } from "react";
import { say } from "@/lib/speech";

type Props = {
  open: boolean;
  giveImage?: string;
  getImage?: string;
  title?: string;
  subtitle?: string;
  primaryLabel?: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
};

/** Full-screen "Hurra!" moment: the two toys swap places, confetti and Bamse cheering. */
export function SwapCelebration({
  open,
  giveImage,
  getImage,
  title = "Woohoo, forslaget er på vei!",
  subtitle = "Nå krysser vi fingrene. Du får et pling så snart de svarer.",
  primaryLabel = "Følg byttet ditt",
  onPrimary,
  secondaryLabel = "Jakt på flere skatter",
  onSecondary,
}: Props) {
  useEffect(() => {
    if (open) say(`Hurra! ${title} ${subtitle}`);
  }, [open, title, subtitle]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[110] flex flex-col items-center justify-center gap-6 bg-background px-6 pt-[var(--app-top-inset,0px)] text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="swap-celebration-title"
        >
          <Confetti />
          <span aria-hidden="true" className="absolute -top-16 -left-16 h-56 w-56 rounded-full bg-secondary/60" />
          <span aria-hidden="true" className="absolute -bottom-20 -right-16 h-64 w-64 rounded-full bg-[hsl(var(--sky-soft))]" />

          <div className="relative flex h-36 w-full max-w-xs items-center justify-between">
            <motion.img
              src={giveImage || "/placeholder.svg"}
              alt=""
              className="h-28 w-28 rounded-[26px] object-cover shadow-xl ring-4 ring-card"
              initial={{ x: 0, rotate: -6 }}
              animate={{ x: [0, 104, 208], y: [0, -40, 0], rotate: [-6, 8, 6] }}
              transition={{ duration: 1.1, delay: 0.35, ease: "easeInOut" }}
            />
            <motion.img
              src={getImage || "/placeholder.svg"}
              alt=""
              className="h-28 w-28 rounded-[26px] object-cover shadow-xl ring-4 ring-card"
              initial={{ x: 0, rotate: 6 }}
              animate={{ x: [0, -104, -208], y: [0, 40, 0], rotate: [6, -8, -6] }}
              transition={{ duration: 1.1, delay: 0.35, ease: "easeInOut" }}
            />
            <motion.span
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 grid h-16 w-16 place-items-center rounded-full bg-card shadow-lg"
              style={{ x: "-50%", y: "-50%" }}
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1.25, 1], rotate: [0, 360] }}
              transition={{ duration: 0.8, delay: 1.3 }}
            >
              <span className="absolute inset-0 animate-[spin_3s_linear_infinite] rounded-full bg-[conic-gradient(from_0deg,#0A9FE0,#7C5CFF,#FF4FA3,#FFD23F,#0A9FE0)]" />
              <span className="absolute inset-[4px] rounded-full bg-card" />
              <ArrowLeftRight className="relative h-8 w-8 text-primary" strokeWidth={2.75} />
            </motion.span>
          </div>

          <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 }}>
            <Mascot size={110} mood="wow" />
          </motion.div>

          <motion.div className="relative space-y-2" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.7 }}>
            <h2 id="swap-celebration-title" className="text-3xl font-extrabold leading-tight">{title}</h2>
            <p className="text-base text-muted-foreground">{subtitle}</p>
          </motion.div>

          <motion.div className="relative grid w-full max-w-sm gap-3" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }}>
            {/* Picture buttons: a big illustration that is the button */}
            <motion.button
              type="button"
              onClick={onPrimary}
              whileTap={{ scale: 0.96 }}
              className="relative flex h-[92px] items-center gap-3 overflow-hidden rounded-[14px] bg-gradient-to-br from-[#2BBEF5] to-[#0A7FC0] pl-4 pr-5 text-left text-white shadow-[0_12px_28px_-10px_rgba(10,127,192,0.7)]"
            >
              <span aria-hidden="true" className="absolute -right-6 -top-8 h-28 w-28 rounded-full bg-white/15" />
              <motion.img
                src="/icons3d/package.png"
                alt=""
                className="relative h-16 w-16 drop-shadow-[0_6px_10px_rgba(0,0,0,0.25)]"
                animate={{ y: [0, -4, 0], rotate: [-4, 4, -4] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
              />
              <span className="relative min-w-0 flex-1">
                <span className="block text-xl font-extrabold leading-tight">{primaryLabel}</span>
                <span className="block text-sm font-semibold text-white/85">Se når de svarer og hva som skjer</span>
              </span>
            </motion.button>
            {onSecondary && (
              <motion.button
                type="button"
                onClick={onSecondary}
                whileTap={{ scale: 0.96 }}
                className="relative flex h-[84px] items-center gap-3 overflow-hidden rounded-[14px] bg-gradient-to-br from-[#FFE27A] to-[#FFB648] pl-4 pr-5 text-left text-foreground shadow-[0_12px_28px_-12px_rgba(255,170,40,0.8)]"
              >
                <span aria-hidden="true" className="absolute -right-4 -bottom-10 h-28 w-28 rounded-full bg-white/25" />
                <motion.img
                  src="/icons3d/teddy.png"
                  alt=""
                  className="relative h-14 w-14 drop-shadow-[0_6px_10px_rgba(0,0,0,0.2)]"
                  animate={{ rotate: [-6, 6, -6] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
                <span className="relative min-w-0 flex-1">
                  <span className="block text-lg font-extrabold leading-tight">{secondaryLabel}</span>
                  <span className="block text-sm font-semibold text-foreground/70">Det dukker opp nye leker hver dag</span>
                </span>
              </motion.button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
