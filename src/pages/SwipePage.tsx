import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import { Search, Plus, RotateCcw, X, Heart, HelpCircle, ArrowUp, MapPin, UserRound, Star, Zap } from "lucide-react";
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

// Exit direction comes from AnimatePresence's `custom` (set when the card is decided).
const EXIT = {
  exit: (dir: Dir) => ({ x: dir === "right" ? 640 : -640, rotate: dir === "right" ? 22 : -22, opacity: 0, transition: { duration: 0.3 } }),
};

/** One swipeable toy card (only the top card is interactive). */
function DeckCard({ toy, top, onDecide, onInfo }: { toy: SwipeToy; top: boolean; onDecide: (d: Dir) => void; onInfo: () => void }) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-260, 0, 260], [-14, 0, 14]);
  const likeOpacity = useTransform(x, [30, SWIPE], [0, 1]);
  const nopeOpacity = useTransform(x, [-SWIPE, -30], [1, 0]);
  const [img, setImg] = useState(0);
  const images = toy.images?.length ? toy.images : ["/placeholder.svg"];
  const first = toy.profiles?.full_name?.split(" ")[0] || "Eier";
  const chips = [toy.listing_type ? TYPE[toy.listing_type] : null, toy.condition ? CONDITION[toy.condition] || toy.condition : null, toy.location]
    .filter(Boolean) as string[];

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > SWIPE || info.velocity.x > 650) onDecide("right");
    else if (info.offset.x < -SWIPE || info.velocity.x < -650) onDecide("left");
  };

  const tap = (e: React.MouseEvent<HTMLDivElement>) => {
    if (images.length < 2) return;
    const r = e.currentTarget.getBoundingClientRect();
    const left = e.clientX - r.left < r.width / 2;
    setImg((i) => (left ? Math.max(0, i - 1) : Math.min(images.length - 1, i + 1)));
  };

  return (
    <motion.div
      className={cn("absolute inset-0 overflow-hidden rounded-[14px] bg-neutral-900", top ? "z-10" : "z-0")}
      style={top ? { x, rotate } : undefined}
      drag={top ? "x" : false}
      dragElastic={0.9}
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={top ? onDragEnd : undefined}
      initial={top ? false : { scale: 0.96 }}
      animate={top ? { scale: 1 } : { scale: 0.96 }}
      variants={EXIT}
      exit="exit"
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
    >
      <div className="absolute inset-0" onClick={top ? tap : undefined}>
        <img src={images[img]} alt={toy.title} draggable={false} className="h-full w-full select-none object-cover" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/40 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] bg-gradient-to-t from-black via-black/60 to-transparent" />
      </div>

      {images.length > 1 && (
        <div className="absolute inset-x-2 top-2 flex gap-1" aria-hidden="true">
          {images.map((_, i) => (
            <span key={i} className={cn("h-[4px] flex-1 rounded-full", i === img ? "bg-white" : "bg-black/30")} />
          ))}
        </div>
      )}

      {top && (
        <>
          <motion.span style={{ opacity: likeOpacity }} className="pointer-events-none absolute left-6 top-14 -rotate-[20deg] rounded-lg border-[5px] border-[#21D07C] px-3 text-[44px] font-black leading-tight tracking-wider text-[#21D07C]">
            LIKER
          </motion.span>
          <motion.span style={{ opacity: nopeOpacity }} className="pointer-events-none absolute right-6 top-14 rotate-[20deg] rounded-lg border-[5px] border-[#FF4D6D] px-3 text-[44px] font-black leading-tight tracking-wider text-[#FF4D6D]">
            NEI
          </motion.span>
        </>
      )}

      <div className="absolute inset-x-0 bottom-0 px-4 pb-[104px] text-white">
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            {toy.listing_type && (
              <span className="mb-2 inline-flex items-center gap-1 rounded-md bg-[#21D07C] px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-black">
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

/** Tinder-style discovery: swipe right = like, left = not interested. */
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
  const [flash, setFlash] = useState<Dir | null>(null);
  const built = useRef(false);

  const { data: toys = [], isLoading } = useQuery({
    queryKey: ["swipe-deck", user?.id],
    queryFn: async () => {
      let q = supabase.from("listings").select(TOY_SELECT).eq("status", "active").order("created_at", { ascending: false }).limit(300);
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
  const visible = useMemo(() => deck.slice(0, 2), [deck]);

  return (
    <div className="swipe-dark flex h-[calc(100dvh-var(--app-top-inset,0px)-var(--app-nav-space))] flex-col bg-black text-white">
      {/* Header */}
      <header className="flex items-center justify-between px-3 pb-1.5 pt-1">
        <div className="flex items-center gap-1">
          <Icon3D name="teddy" size={32} />
          <span className="swipe-gradient-text text-[27px] font-extrabold tracking-tight">lekebytte</span>
        </div>
        <div className="flex items-center gap-1">
          <ReadAloudButton text="Liker du leken? Dra den til høyre. Liker du den ikke? Dra den til venstre." className="text-white/80 hover:bg-white/10" />
          <Button size="icon" variant="ghost" aria-label="Søk i alle leker" onClick={() => navigate("/utforsk")} className="h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <Search className="h-6 w-6" />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Slik bytter du" onClick={() => navigate("/hjelp")} className="h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <HelpCircle className="h-6 w-6" />
          </Button>
          <Button size="icon" variant="ghost" aria-label="Legg ut leke" onClick={() => navigate("/add")} className="h-11 w-11 rounded-full text-white/80 hover:bg-white/10 hover:text-white">
            <Plus className="h-6 w-6" strokeWidth={2.75} />
          </Button>
        </div>
      </header>

      {/* Deck */}
      <div className="relative mx-2 mb-2 flex-1">
        {isLoading && <div className="absolute inset-0 animate-pulse rounded-[14px] bg-neutral-900" />}

        <AnimatePresence custom={exitDir}>
          {visible
            .slice()
            .reverse()
            .map((t) => (
              <DeckCard key={t.id} toy={t} top={t.id === deck[0]?.id} onDecide={decide} onInfo={() => setDetailId(t.id)} />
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

        {/* Tinder-style action buttons floating over the card */}
        {deck.length > 0 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex items-center justify-center gap-3.5">
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={undo} disabled={!history.length} aria-label="Angre"
              className="swipe-btn h-12 w-12 text-[#F7B500] disabled:opacity-40">
              <RotateCcw className="h-6 w-6" strokeWidth={3} />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={() => decide("left")} aria-label="Ikke interessert"
              className="swipe-btn h-[62px] w-[62px] text-[#FF3B6B]">
              <X className="h-9 w-9" strokeWidth={3.5} />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={() => deck[0] && setDetailId(deck[0].id)} aria-label="Bytt nå"
              className="swipe-btn h-12 w-12 text-[#2FA8FF]">
              <Star className="h-6 w-6 fill-current" />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={() => decide("right")} aria-label="Liker"
              className="swipe-btn h-[62px] w-[62px] text-[#21D07C]">
              <Heart className="h-9 w-9 fill-current" />
            </motion.button>
            <motion.button whileTap={{ scale: 0.85 }} type="button" onClick={openWizard} aria-label="Bytt likte leker"
              className="swipe-btn relative h-12 w-12 text-[#B36BFF]">
              <Zap className="h-6 w-6 fill-current" />
              {likesThisRound > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#B36BFF] px-1 text-[11px] font-bold text-white">{likesThisRound}</span>
              )}
            </motion.button>
          </div>
        )}
      </div>


      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} />}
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
