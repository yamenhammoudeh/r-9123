import { motion, AnimatePresence } from "framer-motion";
import { RefreshCw } from "lucide-react";
import { Icon3D } from "@/components/fun/Icon3D";

export type MagicMode = "original" | "remove_bg" | "fun" | "studio";

type Props = {
  results: Partial<Record<MagicMode, string>>;
  selected: MagicMode;
  busy: MagicMode | null;
  onPick: (mode: MagicMode) => void;
  onChangePhoto: () => void;
};

/**
 * Step 1 of the add-toy wizard: the photo is turned into a studio photo automatically.
 * No choices for the child – just a little magic show while it works, then the result.
 */
export function MagicPhotoTools({ results, busy, onChangePhoto }: Props) {
  const studio = results.studio;
  const shown = studio || results.original;
  const working = !!busy;

  return (
    <div className="space-y-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-[18px] bg-muted shadow-[0_18px_40px_-14px_rgba(16,24,48,0.35)]">
        <AnimatePresence mode="wait">
          {shown && (
            <motion.img
              key={shown}
              src={shown}
              alt="Leken din"
              className="h-full w-full object-cover"
              initial={{ opacity: 0, scale: studio ? 0.92 : 1 }}
              animate={{ opacity: working ? 0.35 : 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", stiffness: 160, damping: 20 }}
            />
          )}
        </AnimatePresence>

        {working && (
          <div className="absolute inset-0 grid place-items-center bg-background/40 backdrop-blur-[2px]" role="status" aria-live="polite">
            {/* Shimmer sweep */}
            <motion.span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent"
              animate={{ x: ["0%", "300%"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
            <div className="relative text-center">
              <motion.div
                className="mx-auto w-fit"
                animate={{ rotate: [-12, 12, -12], y: [0, -8, 0] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: "easeInOut" }}
              >
                <Icon3D name="wand" size={76} />
              </motion.div>
              <p className="mt-2 text-lg font-extrabold">Lager studiobilde …</p>
            </div>
          </div>
        )}

        {studio && !working && (
          <motion.span
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 14, delay: 0.2 }}
            className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-card/95 px-3 py-1.5 text-sm font-extrabold shadow-md"
          >
            <Icon3D name="sparkles" size={20} /> Studiobilde
          </motion.span>
        )}

        <button
          type="button"
          onClick={onChangePhoto}
          disabled={working}
          className="absolute right-3 top-3 flex min-h-11 items-center gap-1.5 rounded-full bg-card/95 px-4 text-sm font-bold shadow-md active:scale-95 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" /> Nytt bilde
        </button>
      </div>
    </div>
  );
}
