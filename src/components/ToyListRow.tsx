import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Heart } from "lucide-react";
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
  profiles?: { full_name?: string | null } | null;
};

const TINTS = ["hsl(var(--sun-soft))", "hsl(var(--sky-soft))", "hsl(var(--peach-soft))", "hsl(152 60% 92%)"];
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
export function ToyListRow({ toy, index = 0, onOpen }: { toy: RowToy; index?: number; onOpen: () => void }) {
  const { user } = useAuth();
  const [liked, setLiked] = useState(false);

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

  const owner = toy.profiles?.full_name?.split(" ")[0];
  const sub = [owner ? `hos ${owner}` : null, toy.condition ? CONDITION[toy.condition] || toy.condition : null].filter(Boolean).join(" · ");

  return (
    <motion.div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onOpen()}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index, 10) * 0.035 }}
      className="group flex cursor-pointer items-center gap-3.5 border-b border-border/70 py-4 last:border-b-0 active:bg-muted/50"
    >
      <div
        className="relative h-[174px] w-[174px] shrink-0 rounded-[32px] p-[6px] shadow-[0_10px_24px_-6px_rgba(16,24,48,0.28),0_2px_6px_rgba(16,24,48,0.08)] ring-1 ring-black/5 transition-transform duration-300 group-hover:-rotate-1"
        style={{ background: TINTS[index % TINTS.length] }}
      >
        <div className="h-full w-full overflow-hidden rounded-[26px] border-[3px] border-white bg-white">
          <img src={toy.images?.[0] || "/placeholder.svg"} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-3 text-[17px] font-extrabold leading-snug">{toy.title}</p>
        {sub && <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{sub}</p>}
        <p className="mt-1 text-[15px] font-extrabold">{toy.listing_type ? TYPE[toy.listing_type] || "Til bytte" : "Til bytte"}</p>
      </div>
      <motion.button
        type="button"
        whileTap={{ scale: 0.85 }}
        onClick={toggle}
        aria-pressed={liked}
        aria-label={liked ? `Fjern ${toy.title} fra likte` : `Lik ${toy.title}`}
        className={cn("grid h-11 w-11 shrink-0 self-center place-items-center rounded-full shadow-sm transition-colors", liked ? "bg-[#FF4D6D] text-white" : "bg-secondary text-secondary-foreground")}
      >
        <Heart className={cn("h-5 w-5", liked && "fill-current")} strokeWidth={2.5} />
      </motion.button>
    </motion.div>
  );
}
