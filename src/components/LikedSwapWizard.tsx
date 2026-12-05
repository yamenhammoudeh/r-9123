import { useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import SwapOfferWizard from "@/components/SwapOfferWizard";
import { Mascot } from "@/components/fun/Mascot";
import { Icon3D } from "@/components/fun/Icon3D";
import { useAuth } from "@/contexts/AuthContext";
import { requireLogin } from "@/lib/loginPrompt";
import type { SwipeToy } from "@/lib/swipeStore";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { say } from "@/lib/speech";

type Props = {
  open: boolean;
  onClose: () => void;
  toys: SwipeToy[];
  /** Shown above the list, e.g. "Du har likt 3 leker!" */
  title?: string;
};

/**
 * "Byttemagi": step 1 pick one of your liked toys, step 2 the normal swap
 * wizard (choose what you give, send), then the celebration.
 */
export function LikedSwapWizard({ open, onClose, toys, title = "Klar for å bytte?" }: Props) {
  const { user } = useAuth();
  const [picked, setPicked] = useState<SwipeToy | null>(null);
  const [swapOpen, setSwapOpen] = useState(false);
  useEffect(() => {
    if (open) say(`${title} Trykk på leken du helst vil ha.`);
  }, [open, title]);

  const start = () => {
    if (!picked) return;
    if (!user) {
      requireLogin("Logg inn for å bytte", "Lag en konto for å sende bytteforslag. Lekene du har likt blir med deg.");
      return;
    }
    setSwapOpen(true);
  };

  const close = () => {
    setPicked(null);
    setSwapOpen(false);
    onClose();
  };

  return createPortal(
    <>
      <AnimatePresence>
        {open && !swapOpen && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-background"
            style={{ paddingTop: "var(--app-top-inset, 0px)" }}
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="liked-swap-title"
          >
            <div className="flex items-center justify-between px-4 pt-2">
              <span className="rounded-full bg-[hsl(var(--sun-soft))] px-3 py-1 text-xs font-extrabold">Steg 1 av 2</span>
              <button type="button" onClick={close} aria-label="Lukk" className="grid h-11 w-11 place-items-center rounded-full bg-muted">
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="flex items-center gap-3 px-5 pt-2">
              <Mascot size={72} mood="wow" />
              <div>
                <h2 id="liked-swap-title" className="text-2xl font-extrabold leading-tight">{title}</h2>
                <p className="text-sm text-muted-foreground">Trykk på leken du helst vil ha.</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              {toys.length === 0 ? (
                <p className="py-10 text-center text-muted-foreground">Du har ikke likt noen leker ennå. Sveip til høyre på leker du liker!</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {toys.map((t, i) => {
                    const active = picked?.id === t.id;
                    return (
                      <motion.button
                        key={t.id}
                        type="button"
                        onClick={() => setPicked(t)}
                        aria-pressed={active}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: active ? 1.03 : 1 }}
                        transition={{ delay: Math.min(i, 10) * 0.04 }}
                        className={cn(
                          "relative aspect-[3/4] overflow-hidden rounded-[24px] text-left ring-1 ring-border/60",
                          active && "ring-[4px] ring-primary shadow-xl",
                        )}
                      >
                        <img src={t.images?.[0] || "/placeholder.svg"} alt="" className="absolute inset-0 h-full w-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/80 to-transparent" />
                        <span className="absolute inset-x-3 bottom-3 line-clamp-2 text-sm font-extrabold text-white">{t.title}</span>
                        {active && (
                          <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg">
                            <Check className="h-5 w-5" strokeWidth={3} />
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="border-t border-border bg-background px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
              <Button onClick={start} disabled={!picked} className="h-14 w-full rounded-full text-lg font-extrabold shadow-lg">
                <Icon3D name="swap" size={28} className="mr-2" />
                {picked ? `Bytt til meg «${picked.title.slice(0, 22)}${picked.title.length > 22 ? "…" : ""}»` : "Velg en leke først"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {picked && (
        <SwapOfferWizard
          open={swapOpen}
          onOpenChange={(v) => {
            setSwapOpen(v);
            // Keep `picked` so the wizard stays mounted and its "sent!" celebration can play.
            if (!v) onClose();
          }}
          targetListingId={picked.id}
          sellerId={picked.user_id}
          listingTitle={picked.title}
        />
      )}
    </>,
    document.body,
  );
}
