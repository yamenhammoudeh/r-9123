import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type MotionValue, type PanInfo, type Variants } from "framer-motion";
import { Search, Plus, RotateCcw, X, Heart, ArrowUp, MapPin, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Icon3D } from "@/components/fun/Icon3D";
import { Mascot } from "@/components/fun/Mascot";
import { Confetti } from "@/components/fun/Confetti";
import ListingDetailModal from "@/components/ListingDetailModal";
import { LikedSwapWizard } from "@/components/LikedSwapWizard";
import {
  TOY_SELECT, type SwipeToy, getSeen, markSeen, unmarkSeen, resetSeen,
  likeToy, unlikeToy, fetchLikedToys, syncGuestLikes,
} from "@/lib/swipeStore";
import { cn } from "@/lib/utils";
import { ReadAloudButton } from "@/components/fun/ReadAloudButton";
import { SwipeTutorial, swipeTutorialSeen } from "@/components/fun/SwipeTutorial";
import { say } from "@/lib/speech";
import { playRetroHappySound, playArcadeBackSound } from "@/lib/soundEffects";

const SWIPE = 110;
const WIZARD_EVERY = 3;
const TYPE: Record<string, string> = { swap: "Til bytte", sell: "Til salgs", giveaway: "Gis bort" };
const CONDITION: Record<string, string> = { new: "Ny", like_new: "Som ny", good: "God stand", fair: "Brukt", poor: "Mye brukt" };

type Dir = "left" | "right";

// Exit direction comes from AnimatePresence's `custom`. The card turns away like a page in a flipbook.
const EXIT: Variants = {
  exit: (dir: Dir) => ({
    x: dir === "right" ? 520 : -520,
    rotate: dir === "right" ? 16 : -16,
    rotateY: dir === "right" ? -48 : 48,
    opacity: 0,
    transition: { duration: 0.42, ease: [0.32, 0.72, 0, 1] },
  }),
};
const PAGE_SPRING = { type: "spring", stiffness: 320, damping: 30, mass: 0.8 } as const;

/** One swipeable toy card. depth 0 is the top card; the cards behind it rise as you drag. */
function DeckCard({ toy, depth, progress, hint, onDecide, onInfo }: {
  toy: SwipeToy; depth: number; progress: MotionValue<number>; hint: boolean;
  onDecide: (d: Dir) => void; onInfo: () => void;
}) {
  const top = depth === 0;
  const x = useMotionValue(0);
  // Tilt follows where the finger grabbed: top half tilts one way, bottom half the other, like a real card.
  const grab = useRef(1);
  const rotate = useTransform(x, (v) => (v / 280) * 13 * grab.current);
  const rotateY = useTransform(x, [-300, 0, 300], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [30, SWIPE], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE, -30], [1, 0]);
  const sheenRight = useTransform(x, [0, 260], [0, 0.55]);
  const sheenLeft = useTransform(x, [-260, 0], [0.55, 0]);
  // Cards behind rise and brighten as the top card is dragged away.
  const base = depth === 1 ? 0.94 : 0.88;
  const step = depth === 1 ? 0.06 : 0.06;
  const scale = useTransform(progress, [0, 1], [base, base + step]);
  const y = useTransform(progress, [0, 1], [depth === 1 ? 14 : 28, depth === 1 ? 0 : 14]);
  const dim = useTransform(progress, [0, 1], [depth === 1 ? 0.35 : 0.6, depth === 1 ? 0 : 0.35]);

  const [img, setImg] = useState(0);
  const images = toy.images?.length ? toy.images : ["/placeholder.svg"];
  const first = toy.profiles?.full_name?.split(" ")[0] || "Eier";

  useEffect(() => {
    if (!top) return;
    progress.set(0);
    const off = x.on("change", (v) => progress.set(Math.min(1, Math.abs(v) / (SWIPE * 1.6))));
    return off;
  }, [top, x, progress]);

  // First card: a gentle nudge left and right so children see it can be dragged.
  useEffect(() => {
    if (!top || !hint) return;
    const t = setTimeout(() => {
      animate(x, [0, 46, 0, -46, 0], { duration: 1.6, ease: "easeInOut" });
    }, 900);
    return () => clearTimeout(t);
  }, [top, hint, x]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > SWIPE || info.velocity.x > 600) onDecide("right");
    else if (info.offset.x < -SWIPE || info.velocity.x < -600) onDecide("left");
    else animate(x, 0, PAGE_SPRING);
  };

  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (images.length < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    const left = e.clientX - r.left < r.width / 2;
    setImg((i) => (left ? Math.max(0, i - 1) : Math.min(images.length - 1, i + 1)));
  };

  return (
    <motion.div
      className={cn("absolute inset-0 overflow-hidden rounded-[14px] bg-neutral-900 will-change-transform", top ? "z-10 touch-pan-y" : depth === 1 ? "z-[5]" : "z-0")}
      style={top ? { x, rotate, rotateY, transformPerspective: 1100 } : { scale, y, transformPerspective: 1100 }}
      drag={top ? "x" : false}
      dragElastic={1}
      dragMomentum={false}
      dragConstraints={{ left: 0, right: 0 }}
      onPointerDown={top ? (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        grab.current = e.clientY - r.top < r.height * 0.55 ? 1 : -1;
      } : undefined}
      onDragEnd={top ? onDragEnd : undefined}
      initial={false}
      animate={top ? { scale: 1, y: 0 } : undefined}
      variants={EXIT}
      exit="exit"
      transition={PAGE_SPRING}
    >
      <div className="absolute inset-0" onClick={top ? tap : undefined}>
        <img src={images[img]} alt={toy.title} draggable={false} className="h-full w-full select-none object-cover" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

      {/* Page shading: the edge that lifts catches the light, like turning a page */}
      {top && <>
        <motion.div aria-hidden="true" style={{ opacity: sheenRight }} className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_left,rgba(255,255,255,0.5),rgba(255,255,255,0)_45%)]" />
        <motion.div aria-hidden="true" style={{ opacity: sheenLeft }} className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.5),rgba(255,255,255,0)_45%)]" />
      </>}
      {!top && <motion.div aria-hidden="true" style={{ opacity: dim }} className="pointer-events-none absolute inset-0 bg-black" />}

      {images.length > 1 && (
        <div className="absolute inset-x-2 top-2 flex gap-1" aria-hidden="true">
          {images.map((_, i) => (
            <span key={i} className={cn("h-[4px] flex-1 rounded-full", i === img ? "bg-white" : "bg-black/30")} />
          ))}
        </div>
      )}

      {top && (
        <>
          <motion.span style={{ opacity: likeOpacity }} className="pointer-events-none absolute left-5 top-14 flex -rotate-[14deg] items-center gap-1.5 rounded-2xl bg-white px-3 py-1.5 text-[30px] font-black leading-none text-[#14A862] shadow-xl">
            <Icon3D name="heart" size={34} /> Liker!
          </motion.span>
          <motion.span style={{ opacity: nopeOpacity }} className="pointer-events-none absolute right-5 top-14 flex rotate-[14deg] items-center gap-1.5 rounded-2xl bg-white px-3 py-1.5 text-[30px] font-black leading-none text-[#E2335A] shadow-xl">
            Nei takk <Icon3D name="wave" size={34} />
          </motion.span>
        </>
      )}

      <div className="absolute inset-x-0 bottom-0 px-4 pb-[104px] text-white">
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            {toy.listing_type && (
              <span className="mb-2 inline-flex items-center gap-1 rounded-md bg-[#21D07C] px-2 py-0.5 text-[12px] font-extrabold text-black">
                {TYPE[toy.listing_type] || toy.listing_type}
              </span>
            )}
            <h2 className="line-clamp-2 text-[32px] font-extrabold leading-[1.05] tracking-tight">
              {toy.title}
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-[15px] text-white/90">
              <UserRound className="h-4 w-4 shrink-0" /> hos {first}
              {toy.condition && <span className="text-white/60">· {CONDITION[toy.condition] || toy.condition}</span>}
            </p>
            {toy.location && (
              <p className="mt-0.5 flex items-center gap-1.5 text-[15px] text-white/90">
                <MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{toy.location}</span>
              </p>
            )}
          </div>
          {top && (
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onInfo(); }}
              aria-label="Se detaljer"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-white/90 text-white active:scale-90"
            >
              <ArrowUp className="h-6 w-6" strokeWidth={2.75} />
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/** Swipe discovery: right = I like it, left = no thanks. */
const SwipePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [deck, setDeck] = useState<SwipeToy[]>([]);
  const [history, setHistory] = useState<{ toy: SwipeToy; dir: Dir }[]>([]);
  const [exitDir, setExitDir] = useState<Dir>("left");
  const [likesThisRound, setLikesThisRound] = useState(0);
  const [sinceWizard, setSinceWizard] = useState(0);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [likedToys, setLikedToys] = useState<SwipeToy[]>([]);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [swapId, setSwapId] = useState<string | null>(null);
  const progress = useMotionValue(0);
  const [flash, setFlash] = useState<Dir | null>(null);
  const built = useRef(false);

  const { data: toys = [], isLoading } = useQuery({
    queryKey: ["swipe-deck", user?.id],
    queryFn: async () => {
      let q = supabase.from("listings").select(TOY_SELECT).eq("status", "active").is("swap_day_id" as any, null).order("created_at", { ascending: false }).limit(300);
      if (user?.id) q = q.neq("user_id", user.id);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as SwipeToy[];
    },
  });

  useEffect(() => {
    if (user?.id) syncGuestLikes(user.id).catch(() => {});
  }, [user?.id]);

  // Build the deck from toys not yet seen this round.
  useEffect(() => {
    if (isLoading) return;
    const seen = getSeen();
    setDeck(toys.filter((t) => !seen.has(t.id)));
    built.current = true;
  }, [toys, isLoading]);

  const openWizard = async () => {
    try {
      setLikedToys(await fetchLikedToys(user?.id));
    } catch {
      setLikedToys([]);
    }
    setWizardOpen(true);
  };

  const decide = (dir: Dir) => {
    const toy = deck[0];
    if (!toy) return;
    setExitDir(dir);
    setFlash(dir);
    setTimeout(() => setFlash(null), 650);
    markSeen(toy.id);
    setHistory((h) => [...h.slice(-30), { toy, dir }]);
    setDeck((d) => d.slice(1));
    try { (dir === "right" ? playRetroHappySound : playArcadeBackSound)(); } catch { /* sound is optional */ }
    if (dir === "right") {
      likeToy(toy.id, user?.id).catch(() => {});
      setLikesThisRound((n) => n + 1);
      const next = sinceWizard + 1;
      if (next >= WIZARD_EVERY) {
        setSinceWizard(0);
        setTimeout(openWizard, 450);
      } else setSinceWizard(next);
    }
  };

  const undo = () => {
    const last = history[history.length - 1];
    if (!last) return;
    setHistory((h) => h.slice(0, -1));
    unmarkSeen(last.toy.id);
    if (last.dir === "right") {
      unlikeToy(last.toy.id, user?.id).catch(() => {});
      setLikesThisRound((n) => Math.max(0, n - 1));
      setSinceWizard((n) => Math.max(0, n - 1));
    }
    setDeck((d) => [last.toy, ...d]);
  };

  const restart = () => {
    resetSeen();
    setHistory([]);
    setLikesThisRound(0);
    setDeck([...toys]);
  };

  const ended = built.current && !isLoading && deck.length === 0 && toys.length > 0;

  // Bamse says the name of each new toy (only when read-aloud is on).
  const topId = deck[0]?.id;
  useEffect(() => {
    if (deck[0] && swipeTutorialSeen()) say(deck[0].title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topId]);
  useEffect(() => {
    if (ended) say(likesThisRound > 0 ? "Hurra! Du har sett alle lekene. Vil du bytte noen av dem du likte?" : "Du har sett alle lekene!");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ended]);
  const visible = useMemo(() => deck.slice(0, 3), [deck]);
  const showIntro = history.length < 3;

  return (
    <div className="swipe-dark flex h-[calc(100dvh-var(--app-top-inset,0px)-var(--app-nav-space))] flex-col bg-black text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-3 pb-1.5 pt-1">
        <div className="flex items-center gap-2 pl-1">
          <img src="/icon-192.png" alt="" className="h-8 w-8 rounded-[10px]" />
          <span className="text-[20px] font-extrabold leading-none tracking-tight">Lekebytte</span>
        </div>
        <div className="flex items-center gap-1">
          <ReadAloudButton text="Liker du leken? Dra den til høyre. Liker du den ikke? Dra den til venstre." className="text-white/80 hover:bg-white/10" />
          <Button size="icon" variant="ghost" aria-label="Søk i alle leker" onClick={() => navigate("/utforsk")} className="h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <Search className="h-6 w-6" />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Likte leker" onClick={() => navigate("/likte")} className="relative h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <Heart className="h-6 w-6" />
            {likesThisRound > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[#FF5A7A] px-1 text-[11px] font-bold text-white">{likesThisRound}</span>}
          </Button>
          <Button size="icon" variant="ghost" aria-label="Legg ut leke" onClick={() => navigate("/add")} className="h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <Plus className="h-6 w-6" strokeWidth={2.75} />
          </Button>
        </div>
      </header>

      {/* Deck */}
      {/* How to swipe, shown for the first few toys */}
      <AnimatePresence>
        {showIntro && deck.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="mx-2 mb-2 overflow-hidden"
          >
            <div className="flex items-center justify-between rounded-2xl bg-white/[0.07] px-3 py-2 text-[13px] font-bold">
              <motion.span animate={{ x: [0, -5, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="flex items-center gap-1 text-[#FF7A93]">
                ← Nei takk
              </motion.span>
              <span className="text-white/60">Dra leken</span>
              <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.4 }} className="flex items-center gap-1 text-[#4ADE95]">
                Liker →
              </motion.span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative mx-2 mb-2 flex-1 [perspective:1100px]">
        {isLoading && <div className="absolute inset-0 animate-pulse rounded-[14px] bg-neutral-900" />}

        <AnimatePresence custom={exitDir}>
          {visible
            .slice()
            .reverse()
            .map((t) => (
              <DeckCard key={t.id} toy={t} depth={visible.indexOf(t)} progress={progress} hint={history.length === 0 && t.id === deck[0]?.id}
                onDecide={decide} onInfo={() => setDetailId(t.id)} />
            ))}
        </AnimatePresence>

        {deck.length > 0 && <SwipeTutorial />}

        {/* Feedback flash */}
        <AnimatePresence>
          {flash && (
            <motion.div
              key={flash}
              className="pointer-events-none absolute inset-0 z-20 grid place-items-center"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.3 }}
            >
              <span className={cn("grid h-24 w-24 place-items-center rounded-full shadow-2xl", flash === "right" ? "bg-white" : "bg-white/90")}>
                {flash === "right" ? <Icon3D name="heart" size={60} /> : <X className="h-12 w-12 text-[#FF4D6D]" strokeWidth={3} />}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* End of deck */}
        {ended && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-[14px] bg-[hsl(var(--sun-soft))] px-6 text-center text-foreground"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
          >
            <Confetti pieces={60} />
            <Mascot size={130} mood="wow" />
            <div>
              <h2 className="text-[28px] font-extrabold leading-tight">Du har sett alle lekene!</h2>
              <p className="mt-1 text-base text-muted-foreground">
                {likesThisRound > 0 ? `Du likte ${likesThisRound} ${likesThisRound === 1 ? "leke" : "leker"} denne runden.` : "Kom tilbake snart – det kommer nye leker hele tiden."}
              </p>
            </div>
            <div className="grid w-full max-w-xs gap-2">
              {likesThisRound > 0 && (
                <Button onClick={openWizard} className="h-14 rounded-full text-lg font-extrabold">
                  <Icon3D name="swap" size={26} className="mr-2" /> Bytt likte leker
                </Button>
              )}
              <Button variant="outline" onClick={restart} className="h-14 rounded-full border-2 bg-card text-base font-bold">
                <RotateCcw className="mr-2 h-5 w-5" /> Se alle igjen
              </Button>
            </div>
          </motion.div>
        )}

        {!isLoading && toys.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[14px] bg-neutral-900 px-6 text-center">
            <Mascot size={120} mood="happy" />
            <h2 className="text-2xl font-extrabold">Ingen leker ennå</h2>
            <p className="text-muted-foreground">Bli den første som legger ut en leke!</p>
            <Button onClick={() => navigate("/add")} className="h-12 rounded-full px-6 font-extrabold">Legg ut leke</Button>
          </div>
        )}

        {/* Action buttons: no thanks, swap now, like */}
        {deck.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex items-center justify-center gap-3">
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={undo} disabled={!history.length} aria-label="Angre"
              className="swipe-btn h-11 w-11 text-white/80 disabled:opacity-30">
              <RotateCcw className="h-5 w-5" strokeWidth={2.75} />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={() => decide("left")} aria-label="Nei takk"
              className="swipe-btn h-16 w-16 text-[#FF5577]">
              <X className="h-9 w-9" strokeWidth={3.25} />
            </motion.button>
            <motion.button whileTap={{ scale: 0.9 }} type="button" onClick={() => deck[0] && setSwapId(deck[0].id)} aria-label="Bytt denne leken"
              className="pointer-events-auto flex h-16 items-center gap-1.5 rounded-full bg-white pl-3 pr-5 text-lg font-extrabold text-neutral-900 shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
              <Icon3D name="swap" size={36} /> Bytt
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={() => decide("right")} aria-label="Liker"
              className="swipe-btn h-16 w-16">
              <Icon3D name="heart" size={38} />
            </motion.button>
          </div>
        )}
      </div>


      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} />}
      {swapId && <ListingDetailModal open={!!swapId} onOpenChange={(o) => !o && setSwapId(null)} listingId={swapId} initialAction="swap" />}
      <LikedSwapWizard
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        toys={likedToys}
        title={likedToys.length >= WIZARD_EVERY ? `Du har likt ${likedToys.length} leker!` : "Klar for å bytte?"}
      />
    </div>
  );
};

export default SwipePage;
