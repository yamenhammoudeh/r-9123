import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Heart, MessageCircle, Flag, ChevronDown, Star, ShoppingBag } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Icon3D } from "@/components/fun/Icon3D";
import { FollowSellerButton } from "@/components/FollowSellerButton";
import { say } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Listing = {
  id: string;
  title: string;
  description?: string | null;
  images?: string[] | null;
  listing_type?: string | null;
  condition?: string | null;
  location?: string | null;
  status?: string | null;
  price?: number | string | null;
  user_id: string;
  profiles?: { full_name?: string | null; avatar_url?: string | null; school_name?: string | null } | null;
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
  onBuy?: () => void;
  onMessage: () => void;
  onFavorite: () => void;
  onReport: () => void;
  onReview: () => void;
  onSeller: () => void;
  children?: ReactNode;
};

const CONDITION: Record<string, string> = { new: "Ny", like_new: "Som ny", good: "God stand", fair: "Brukt", poor: "Mye brukt" };
const TYPE: Record<string, string> = { swap: "Til bytte", sell: "Til salgs", giveaway: "Gis bort" };

/** Toy page in the light "shop" style: big title, photo on a sunny blob, one big blue action. */
export function ToyDetailSheet(props: Props) {
  const { open, onClose, listing, isLoading } = props;
  const [img, setImg] = useState(0);
  const [more, setMore] = useState(false);
  const [liked, setLiked] = useState(false);
  const images = listing?.images?.length ? listing.images : ["/placeholder.svg"];
  const first = listing?.profiles?.full_name?.split(" ")[0] || "Eier";
  const place = (listing?.location?.split(",").pop()?.trim() || listing?.location || "").replace(/^\d{4}\s*/, "");
  const unavailable = listing?.status === "swapped" ? "Allerede byttet" : listing?.status === "sold" ? "Solgt" : listing?.status === "inactive" ? "Ikke tilgjengelig" : null;

  useEffect(() => {
    if (!open) return;
    setImg(0);
    setMore(false);
    setLiked(false);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, listing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open && listing?.title) say(`${listing.title}. Trykk på den blå knappen for å bytte.`);
  }, [open, listing?.title]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 40 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          role="dialog"
          aria-modal="true"
          aria-label={listing?.title || "Leke"}
        >
          {/* Top bar */}
          {/* Top bar: glued to the very top (also behind the status bar), solid so nothing shows through. */}
          <div
            className="sticky z-20 flex h-[calc(var(--app-top-inset,0px)+48px)] items-end justify-between bg-background px-2 pb-1 shadow-[0_6px_14px_-12px_rgba(16,24,48,0.35)]"
            style={{ top: 0 }}
          >
            <button type="button" onClick={onClose} aria-label="Tilbake" className="grid h-10 w-10 place-items-center rounded-full active:scale-90 active:bg-muted">
              <ArrowLeft className="h-6 w-6" strokeWidth={2.5} />
            </button>
            <div className="flex items-center gap-1">
              <button type="button" onClick={props.onReport} aria-label="Rapporter annonse" className="grid h-10 w-10 place-items-center rounded-full text-muted-foreground">
                <Flag className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setLiked(true);
                  props.onFavorite();
                }}
                aria-label="Lagre i likte"
                className={cn("grid h-10 w-10 place-items-center rounded-full active:scale-90", liked ? "bg-[#FF4D6D] text-white" : "")}
              >
                <Heart className={cn("h-6 w-6", liked && "fill-current")} />
              </button>
            </div>
          </div>

          {isLoading || !listing ? (
            <div className="space-y-4 p-5">
              <div className="h-10 w-3/4 animate-pulse rounded-xl bg-muted" />
              <div className="aspect-square animate-pulse rounded-[14px] bg-muted" />
            </div>
          ) : (
            <div className="pb-[max(24px,env(safe-area-inset-bottom))]">
              {/* Title + photo on a sunny blob */}
              <section className="relative overflow-hidden px-5 pb-2">
                <span aria-hidden="true" className="absolute -right-24 top-10 h-[320px] w-[320px] rounded-full bg-secondary/80" />
                <div className="relative z-10">
                  {unavailable && <span className="mb-2 inline-block rounded-full bg-foreground px-3 py-1 text-xs font-extrabold text-background">{unavailable}</span>}
                  <h1 className="max-w-[85%] text-[34px] font-extrabold leading-[1.05] tracking-tight">{listing.title}</h1>
                  <p className="mt-1.5 text-[15px] text-muted-foreground">hos {first}{place ? ` · ${place}` : ""}</p>
                  <p className="mt-2 text-xl font-extrabold">{TYPE[listing.listing_type || "swap"] || "Til bytte"}</p>
                </div>
                <div className="relative z-10 mx-auto mt-4 w-full">
                  <div className="relative aspect-square overflow-hidden rounded-[14px] bg-card shadow-[0_22px_44px_-12px_rgba(16,24,48,0.32)]">
                    <AnimatePresence initial={false} mode="wait">
                      <motion.img
                        key={images[img]}
                        src={images[img]}
                        alt={`${listing.title} – bilde ${img + 1} av ${images.length}`}
                        className="absolute inset-0 h-full w-full object-cover"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      />
                    </AnimatePresence>
                  </div>
                  {images.length > 1 && (
                    <div className="mt-3 flex justify-center gap-2">
                      {images.slice(0, 8).map((src, i) => (
                        <button
                          key={src + i}
                          type="button"
                          onClick={() => setImg(i)}
                          aria-label={`Vis bilde ${i + 1}`}
                          className={cn("h-16 w-16 overflow-hidden rounded-lg border-2", i === img ? "border-primary" : "border-transparent opacity-70")}
                        >
                          <img src={src} alt="" className="h-full w-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              {/* Main action */}
              <div className="mt-5 flex gap-3 px-5">
                {!props.isOwn ? (
                  <>
                    <button
                      type="button"
                      onClick={props.onSwap}
                      disabled={!!unavailable}
                      className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] bg-primary px-4 text-[17px] font-extrabold text-primary-foreground shadow-[0_6px_16px_-6px_hsl(var(--primary)/0.6)] active:scale-[0.98] disabled:opacity-50"
                    >
                      Foreslå bytte <ArrowRight className="h-5 w-5 shrink-0" />
                    </button>
                    {props.onBuy && Number(listing.price || 0) > 0 && (
                      <button
                        type="button"
                        onClick={props.onBuy}
                        disabled={!!unavailable}
                        aria-label={`Kjøp for ${Math.round(Number(listing.price))} kroner`}
                        className="flex h-14 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[14px] bg-secondary px-4 text-[17px] font-extrabold text-secondary-foreground tabular-nums active:scale-95 disabled:opacity-50"
                      >
                        <ShoppingBag className="h-5 w-5" /> {Math.round(Number(listing.price))} kr
                      </button>
                    )}
                    <button type="button" onClick={props.onMessage} aria-label={`Send melding til ${first}`} className="grid h-14 w-14 shrink-0 place-items-center rounded-[14px] bg-muted active:scale-95">
                      <MessageCircle className="h-6 w-6" />
                    </button>
                  </>
                ) : (
                  <p className="w-full rounded-[14px] bg-muted p-4 text-center font-bold">Dette er din leke</p>
                )}
              </div>

              {/* Feature row */}
              <div className="mx-5 mt-6 grid grid-cols-3 gap-2 border-b border-border pb-5 text-center">
                <div className="flex flex-col items-center gap-1">
                  <Icon3D name="star" size={32} />
                  <span className="text-xs text-muted-foreground">Tilstand</span>
                  <span className="text-sm font-bold">{listing.condition ? CONDITION[listing.condition] || listing.condition : "—"}</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <Icon3D name="pin" size={32} />
                  <span className="text-xs text-muted-foreground">Sted</span>
                  <span className="line-clamp-1 text-sm font-bold">{props.distance != null ? `${props.distance} km` : place || "—"}</span>
                </div>
                <button type="button" onClick={props.onSeller} className="flex flex-col items-center gap-1">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={listing.profiles?.avatar_url || undefined} />
                    <AvatarFallback className="bg-[hsl(var(--sky-soft))] text-xs font-bold">{first[0]}</AvatarFallback>
                  </Avatar>
                  <span className="text-xs text-muted-foreground">Eier</span>
                  <span className="inline-flex items-center gap-1 text-sm font-bold">
                    {first}
                    {props.averageRating && (
                      <>
                        <Star className="h-3.5 w-3.5 fill-secondary text-secondary" /> {props.averageRating}
                      </>
                    )}
                  </span>
                </button>
              </div>
              {listing.profiles?.school_name && (
                <div className="mx-5 mt-4 flex items-center gap-3 rounded-[14px] bg-[hsl(var(--sun-soft))] px-4 py-3">
                  <span className="text-2xl" aria-hidden="true">🏫</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-muted-foreground">{first} går på</span>
                    <span className="block truncate text-[15px] font-bold">{listing.profiles.school_name}</span>
                  </span>
                </div>
              )}
              {listing.user_id && <FollowSellerButton sellerId={listing.user_id} name={first} className="mx-5 mt-4" />}

              {/* Description */}
              {listing.description && (
                <section className="mx-5 mt-4">
                  <button type="button" onClick={() => setMore((m) => !m)} aria-expanded={more} className="flex min-h-11 w-full items-center justify-between">
                    <h2 className="text-lg font-extrabold">Om leken</h2>
                    <ChevronDown className={cn("h-5 w-5 transition-transform", more && "rotate-180")} />
                  </button>
                  <p className={cn("whitespace-pre-wrap text-[15px] leading-relaxed text-muted-foreground", !more && "line-clamp-4")}>{listing.description}</p>
                </section>
              )}

              {props.canReview && (
                <button type="button" onClick={props.onReview} className="mx-5 mt-5 flex min-h-12 w-[calc(100%-40px)] items-center justify-center gap-2 rounded-[14px] border border-border text-sm font-bold active:bg-muted">
                  <Icon3D name="star" size={22} /> Gi {first} en stjerne
                </button>
              )}
            </div>
          )}
          {props.children}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
