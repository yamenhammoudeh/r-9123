import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useMotionValue, useTransform, animate, type PanInfo } from "framer-motion";
import { X, Info, MapPin, Star, Flag, MessageCircle, ChevronDown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Icon3D } from "@/components/fun/Icon3D";
import { cn } from "@/lib/utils";

type Listing = {
  id: string;
  title: string;
  description?: string | null;
  images?: string[] | null;
  listing_type?: string | null;
  condition?: string | null;
  price?: number | null;
  location?: string | null;
  status?: string | null;
  user_id: string;
  profiles?: { full_name?: string | null; avatar_url?: string | null } | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  listing?: Listing | null;
  isLoading?: boolean;
  distance?: number | null;
  averageRating?: string | null;
  reviewCount?: number;
  isOwn?: boolean;
  canReview?: boolean;
  onSwap: () => void;
  onMessage: () => void;
  onFavorite: () => void;
  onReport: () => void;
  onReview: () => void;
  onSeller: () => void;
  /** Dialogs (swap wizard, report…) rendered above the card */
  children?: ReactNode;
};

const CONDITION: Record<string, string> = {
  new: "Ny", like_new: "Som ny", good: "God stand", fair: "Brukt", poor: "Mye brukt",
};
const TYPE: Record<string, string> = { swap: "Til bytte", sell: "Til salgs", giveaway: "Gis bort" };

const SWIPE = 110;

/** Full-screen, Tinder-style toy card: big photo, image bars, swipe left/down = close, right = swap. */
export function ToySwipeCard(props: Props) {
  const { open, onClose, listing, isLoading } = props;
  const [img, setImg] = useState(0);
  const [details, setDetails] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotate = useTransform(x, [-240, 0, 240], [-12, 0, 12]);
  const nopeOpacity = useTransform(x, [-SWIPE, -30], [1, 0]);
  const swapOpacity = useTransform(x, [30, SWIPE], [0, 1]);

  const images = listing?.images?.length ? listing.images : ["/placeholder.svg"];

  useEffect(() => {
    if (!open) return;
    setImg(0);
    setDetails(false);
    x.set(0);
    y.set(0);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, listing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const flyOut = (dx: number, dy: number, then: () => void) => {
    animate(x, dx, { duration: 0.25 });
    animate(y, dy, { duration: 0.25 }).then(() => {
      then();
      x.set(0);
      y.set(0);
    });
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x < -SWIPE || info.velocity.x < -600) return flyOut(-600, info.offset.y, onClose);
    if (info.offset.y > SWIPE * 1.4 || info.velocity.y > 800) return flyOut(0, 900, onClose);
    if (!props.isOwn && (info.offset.x > SWIPE || info.velocity.x > 600)) {
      animate(x, 0, { type: "spring", stiffness: 300, damping: 26 });
      animate(y, 0, { type: "spring", stiffness: 300, damping: 26 });
      return props.onSwap();
    }
    animate(x, 0, { type: "spring", stiffness: 300, damping: 26 });
    animate(y, 0, { type: "spring", stiffness: 300, damping: 26 });
  };

  const tapPhoto = (e: React.MouseEvent<HTMLDivElement>) => {
    if (images.length < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    const left = e.clientX - r.left < r.width / 3;
    setImg((i) => (left ? Math.max(0, i - 1) : Math.min(images.length - 1, i + 1)));
  };

  const first = listing?.profiles?.full_name?.split(" ")[0] || "Eier";
  const chips = [
    listing?.listing_type ? TYPE[listing.listing_type] : null,
    listing?.condition ? CONDITION[listing.condition] || listing.condition : null,
    props.distance != null ? `${props.distance} km unna` : listing?.location || null,
  ].filter(Boolean) as string[];
  const unavailable = listing?.status === "swapped" ? "Byttet" : listing?.status === "sold" ? "Solgt" : listing?.status === "inactive" ? "Ikke tilgjengelig" : null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex flex-col bg-[hsl(var(--foreground)/0.92)] backdrop-blur-md"
          style={{ paddingTop: "max(var(--app-top-inset, 0px), 10px)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-label={listing?.title || "Leke"}
        >
          {/* Card */}
          <div className="relative flex-1 px-3 pt-1">
            <motion.div
              className="relative h-full overflow-hidden rounded-[32px] bg-card shadow-2xl"
              style={{ x, y, rotate }}
              drag={details ? false : true}
              dragElastic={0.7}
              dragConstraints={{ left: 0, right: 0, top: 0, bottom: 0 }}
              onDragEnd={onDragEnd}
              initial={{ scale: 0.92, y: 40, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            >
              {/* Photo */}
              <div className="absolute inset-0 bg-muted" onClick={tapPhoto}>
                {isLoading ? (
                  <div className="h-full w-full animate-pulse bg-muted" />
                ) : (
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={images[img]}
                      src={images[img]}
                      alt={`${listing?.title || "Leke"} – bilde ${img + 1} av ${images.length}`}
                      className="absolute inset-0 h-full w-full object-cover"
                      draggable={false}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    />
                  </AnimatePresence>
                )}
                <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/45 to-transparent" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
              </div>

              {/* Image bars */}
              {images.length > 1 && (
                <div className="absolute inset-x-4 top-3 flex gap-1.5" aria-hidden="true">
                  {images.map((_, i) => (
                    <span key={i} className={cn("h-1 flex-1 rounded-full", i === img ? "bg-white" : "bg-white/40")} />
                  ))}
                </div>
              )}

              {/* Close – always visible */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Lukk"
                className="absolute left-3 top-6 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-foreground shadow-lg active:scale-90"
              >
                <X className="h-6 w-6" strokeWidth={2.75} />
              </button>
              <button
                type="button"
                onClick={props.onReport}
                aria-label="Rapporter annonse"
                className="absolute right-3 top-6 grid h-11 w-11 place-items-center rounded-full bg-black/35 text-white backdrop-blur-sm active:scale-90"
              >
                <Flag className="h-5 w-5" />
              </button>

              {/* Swipe stamps */}
              <motion.span
                aria-hidden="true"
                style={{ opacity: nopeOpacity }}
                className="pointer-events-none absolute right-6 top-24 rotate-12 rounded-2xl border-4 border-white px-4 py-1 text-3xl font-black tracking-wider text-white"
              >
                LUKK
              </motion.span>
              {!props.isOwn && (
                <motion.span
                  aria-hidden="true"
                  style={{ opacity: swapOpacity }}
                  className="pointer-events-none absolute left-6 top-24 -rotate-12 rounded-2xl border-4 border-secondary px-4 py-1 text-3xl font-black tracking-wider text-secondary"
                >
                  BYTT!
                </motion.span>
              )}

              {/* Info overlay (Tinder style) */}
              <div className="absolute inset-x-0 bottom-0 p-5 text-white">
                {unavailable && (
                  <span className="mb-2 inline-block rounded-full bg-white px-3 py-1 text-xs font-extrabold uppercase text-foreground">{unavailable}</span>
                )}
                <div className="flex items-end gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[30px] font-extrabold leading-[1.05] tracking-tight drop-shadow">{listing?.title || " "}</h2>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {chips.map((c) => (
                        <span key={c} className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-md">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetails((d) => !d)}
                    aria-expanded={details}
                    aria-label={details ? "Skjul detaljer" : "Vis detaljer"}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/95 text-foreground shadow-lg active:scale-90"
                  >
                    {details ? <ChevronDown className="h-6 w-6" /> : <Info className="h-6 w-6" />}
                  </button>
                </div>

                <button type="button" onClick={props.onSeller} className="mt-3 flex min-h-11 items-center gap-2.5 text-left">
                  <Avatar className="h-9 w-9 ring-2 ring-white/70">
                    <AvatarImage src={listing?.profiles?.avatar_url || undefined} />
                    <AvatarFallback className="bg-[hsl(var(--sky-soft))] font-bold text-foreground">{first[0]}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-bold">{first}</span>
                  {props.averageRating && (
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-white/90">
                      <Star className="h-4 w-4 fill-secondary text-secondary" /> {props.averageRating} ({props.reviewCount})
                    </span>
                  )}
                </button>
              </div>

              {/* Details sheet */}
              <AnimatePresence>
                {details && (
                  <motion.div
                    className="absolute inset-x-0 bottom-0 max-h-[70%] overflow-y-auto rounded-t-[28px] bg-card p-5 text-foreground shadow-2xl"
                    initial={{ y: "100%" }}
                    animate={{ y: 0 }}
                    exit={{ y: "100%" }}
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  >
                    <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-border" />
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="text-2xl font-extrabold leading-tight">{listing?.title}</h2>
                      <button type="button" onClick={() => setDetails(false)} aria-label="Skjul detaljer" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted">
                        <ChevronDown className="h-6 w-6" />
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {chips.map((c) => (
                        <span key={c} className="rounded-full bg-muted px-3 py-1 text-xs font-bold">{c}</span>
                      ))}
                    </div>
                    {listing?.description && (
                      <p className="mt-4 whitespace-pre-wrap text-[15px] leading-relaxed text-muted-foreground">{listing.description}</p>
                    )}
                    {listing?.location && (
                      <p className="mt-4 flex items-center gap-1.5 text-sm font-semibold">
                        <MapPin className="h-4 w-4 text-primary" /> {listing.location}
                      </p>
                    )}
                    {props.canReview && (
                      <button type="button" onClick={props.onReview} className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-border text-sm font-bold">
                        <Icon3D name="star" size={22} /> Gi vurdering til {first}
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Action row */}
          <div className="flex items-center justify-center gap-4 px-6 pb-[max(16px,env(safe-area-inset-bottom))] pt-4">
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => flyOut(-600, 0, onClose)}
              aria-label="Lukk"
              className="grid h-16 w-16 place-items-center rounded-full bg-card text-[#FF4D6D] shadow-xl"
            >
              <X className="h-8 w-8" strokeWidth={3} />
            </motion.button>
            <motion.button
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={props.onFavorite}
              aria-label="Lagre"
              className="grid h-14 w-14 place-items-center rounded-full bg-card shadow-xl"
            >
              <Icon3D name="heart" size={32} />
            </motion.button>
            {!props.isOwn && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={props.onSwap}
                aria-label="Bytt"
                className="flex h-[72px] items-center gap-2 rounded-full bg-primary pl-4 pr-6 text-lg font-extrabold text-primary-foreground shadow-[0_10px_30px_hsl(var(--primary)/0.5)]"
              >
                <span className="grid h-12 w-12 place-items-center rounded-full bg-card">
                  <Icon3D name="swap" size={32} />
                </span>
                Bytt!
              </motion.button>
            )}
            {!props.isOwn && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={props.onMessage}
                aria-label="Send melding"
                className="grid h-14 w-14 place-items-center rounded-full bg-card text-primary shadow-xl"
              >
                <MessageCircle className="h-7 w-7" />
              </motion.button>
            )}
          </div>
          {props.children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
