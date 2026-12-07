import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Heart, ArrowLeftRight, ShoppingBag, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { likeToy, unlikeToy, getGuestLikes, LIKES_CHANGED } from "@/lib/swipeStore";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export type RowToy = {
  id: string;
  title: string;
  images?: string[] | null;
  listing_type?: string | null;
  condition?: string | null;
  location?: string | null;
  category?: string | null;
  price?: number | string | null;
  user_id?: string | null;
  profiles?: { full_name?: string | null } | null;
};

const TYPE: Record<string, string> = { swap: "Til bytte", sell: "Til salgs", giveaway: "Gis bort" };
const CONDITION: Record<string, string> = { new: "Ny", like_new: "Som ny", good: "God stand", fair: "Brukt", poor: "Mye brukt" };

let likedCache: Set<string> | null = null;
async function loadLiked(userId?: string | null) {
  if (!userId) return new Set(getGuestLikes());
  if (likedCache) return likedCache;
  const { data } = await supabase.from("favorites").select("listing_id").eq("user_id", userId);
  likedCache = new Set((data || []).map((r) => r.listing_id));
  return likedCache;
}

/** Shop-style row: soft picture tile, name, owner/place, type – and a round yellow like button. */
export type RowAction = "swap" | "buy";

export function ToyListRow({ toy, index = 0, onOpen, onAction }: { toy: RowToy; index?: number; onOpen: () => void; onAction?: (a: RowAction) => void }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);
  const navigate = useNavigate();
  const isOwn = !!user?.id && toy.user_id === user.id;

  useEffect(() => {
    let alive = true;
    const refresh = () => loadLiked(user?.id).then((s) => alive && setLiked(s.has(toy.id)));
    refresh();
    const onChange = () => {
      likedCache = null;
      refresh();
    };
    window.addEventListener(LIKES_CHANGED, onChange);
    return () => {
      alive = false;
      window.removeEventListener(LIKES_CHANGED, onChange);
    };
  }, [toy.id, user?.id]);

  const toggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked((v) => !v);
    try {
      if (liked) await unlikeToy(toy.id, user?.id);
      else await likeToy(toy.id, user?.id);
    } catch {
      setLiked(liked);
    }
  };

  const price = Number(toy.price || 0);
  const canBuy = price > 0;
  const act = (a: RowAction) => (e: React.MouseEvent) => {
    e.stopPropagation();
    (onAction || (() => onOpen()))(a);
  };
  const owner = toy.profiles?.full_name?.split(" ")[0];
  const sub = [owner ? `hos ${owner}` : null, toy.condition ? CONDITION[toy.condition] || toy.condition : null].filter(Boolean).join(" · ");

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}
      initial={{ opacity: 0, y: 28, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-40px" }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 220, damping: 24, delay: Math.min(index, 3) * 0.05 }}
      className="group cursor-pointer py-4"
    >
      {/* Big photo, gently rounded */}
      <div className="relative aspect-[5/4] w-full overflow-hidden rounded-[14px] bg-muted shadow-[0_18px_36px_-14px_rgba(16,24,48,0.38),0_3px_8px_rgba(16,24,48,0.07)]">
        <img
          src={toy.images?.[0] || "/placeholder.svg"}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
        <span className="absolute left-3 top-3 rounded-full bg-card/95 px-3 py-1 text-[13px] font-extrabold shadow-sm">
          {toy.listing_type ? TYPE[toy.listing_type] || "Til bytte" : "Til bytte"}
        </span>
        {/* Quick actions: swap, buy (when it has a price) and like */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          {isOwn ? (
            <motion.button
              type="button"
              whileTap={{ scale: 0.85 }}
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/listing/${toy.id}/edit`);
              }}
              aria-label={`Dette er din leke. Endre ${toy.title}`}
              className="flex h-12 items-center gap-1.5 rounded-full bg-card/95 pl-3.5 pr-4 text-[15px] font-extrabold text-foreground shadow-lg"
            >
              <Pencil className="h-5 w-5" strokeWidth={2.5} /> Din leke · Endre
            </motion.button>
          ) : (<>
          <motion.button
            type="button"
            whileTap={{ scale: 0.8 }}
            onClick={act("swap")}
            aria-label={`Bytt til deg ${toy.title}`}
            className="flex h-12 items-center gap-1.5 rounded-full bg-primary pl-3.5 pr-4 text-[15px] font-extrabold text-primary-foreground shadow-lg"
          >
            <ArrowLeftRight className="h-5 w-5" strokeWidth={2.75} /> Bytt
          </motion.button>
          {canBuy && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.8 }}
              onClick={act("buy")}
              aria-label={`Kjøp ${toy.title} for ${price} kroner`}
              className="flex h-12 items-center gap-1.5 rounded-full bg-secondary pl-3.5 pr-4 text-[15px] font-extrabold text-secondary-foreground shadow-lg"
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={2.5} /> {Math.round(price)} kr
            </motion.button>
          )}
          </>)}
          {!isOwn && <motion.button
            type="button"
            whileTap={{ scale: 0.75 }}
            animate={liked ? { scale: [1, 1.3, 1] } : { scale: 1 }}
            transition={{ duration: 0.35 }}
            onClick={toggle}
            aria-pressed={liked}
            aria-label={liked ? `Fjern ${toy.title} fra likte` : `Lik ${toy.title}`}
            className={cn(
              "grid h-12 w-12 place-items-center rounded-full shadow-lg transition-colors",
              liked ? "bg-[#FF4D6D] text-white" : "bg-card/95 text-foreground",
            )}
          >
            <Heart className={cn("h-6 w-6", liked && "fill-current")} strokeWidth={2.5} />
          </motion.button>}
        </div>
      </div>
      <div className="mt-3 px-0.5">
        <p className="line-clamp-2 text-[19px] font-extrabold leading-snug">{toy.title}</p>
        {sub && <p className="mt-0.5 truncate text-[14px] text-muted-foreground">{sub}</p>}
      </div>
    </motion.div>
  );
}
