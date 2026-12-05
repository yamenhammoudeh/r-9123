import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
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
  title = "Bytteforslaget er sendt!",
  subtitle = "Vi sier fra med en gang den andre familien svarer.",
  primaryLabel = "Se byttene mine",
  onPrimary,
  secondaryLabel = "Finn flere leker",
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
              <Icon3D name="swap" size={44} />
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
            <Button onClick={onPrimary} className="h-14 rounded-full text-lg font-extrabold shadow-lg">{primaryLabel}</Button>
            {onSecondary && (
              <Button variant="outline" onClick={onSecondary} className="h-14 rounded-full border-2 text-base font-bold">{secondaryLabel}</Button>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
