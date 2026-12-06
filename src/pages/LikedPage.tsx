import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Icon3D } from "@/components/fun/Icon3D";
import { Mascot } from "@/components/fun/Mascot";
import ListingDetailModal from "@/components/ListingDetailModal";
import { LikedSwapWizard } from "@/components/LikedSwapWizard";
import { fetchLikedToys, unlikeToy, LIKES_CHANGED } from "@/lib/swipeStore";

/** "Likte" – every toy you swiped right on, with one tap to start swapping. */
const LikedPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [wizard, setWizard] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { data: toys = [], isLoading, refetch } = useQuery({
    queryKey: ["liked-toys", user?.id],
    queryFn: () => fetchLikedToys(user?.id),
  });

  useEffect(() => {
    const r = () => refetch();
    window.addEventListener(LIKES_CHANGED, r);
    return () => window.removeEventListener(LIKES_CHANGED, r);
  }, [refetch]);

  const remove = async (id: string) => {
    qc.setQueryData(["liked-toys", user?.id], (old: any) => (old || []).filter((t: any) => t.id !== id));
    await unlikeToy(id, user?.id);
  };

  return (
    <div className="min-h-screen bg-background pb-6">
      <header className="app-header sticky top-0 z-10 px-4 pb-3 pt-3">
        <div className="flex min-h-11 items-center justify-between">
          <h1 className="flex items-center gap-2 text-[28px] font-extrabold leading-none tracking-tight">
            <Icon3D name="heart" size={30} /> Likte
          </h1>
          <span className="app-header-muted text-[13px]">{toys.length} leker</span>
        </div>
      </header>

      <div className="px-3 pt-3">
        {toys.length > 0 && (
          <motion.button
            type="button"
            onClick={() => setWizard(true)}
            whileTap={{ scale: 0.98 }}
            className="relative mb-4 flex w-full items-center gap-3 overflow-hidden rounded-[26px] bg-primary p-4 text-left text-primary-foreground shadow-[0_10px_30px_hsl(var(--primary)/0.35)]"
          >
            <span aria-hidden="true" className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/15" />
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-card">
              <Icon3D name="swap" size={38} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-extrabold leading-tight">Start byttemagi</span>
              <span className="block text-sm text-primary-foreground/85">Velg en likt leke og send et bytteforslag</span>
            </span>
          </motion.button>
        )}

        {isLoading ? (
          <div className="grid grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[3/4] animate-pulse rounded-[24px] bg-muted" />)}
          </div>
        ) : toys.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <div className="grid h-40 w-40 place-items-center rounded-full bg-[hsl(var(--peach-soft))]"><Mascot size={120} mood="wink" /></div>
            <h2 className="text-2xl font-extrabold">Ingen likte leker ennå</h2>
            <p className="text-muted-foreground">Sveip til høyre på leker du liker, så havner de her.</p>
            <Button onClick={() => navigate("/sveip")} className="mt-1 h-12 rounded-full px-6 font-extrabold">Begynn å sveipe</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <AnimatePresence>
              {toys.map((t, i) => (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ delay: Math.min(i, 10) * 0.03 }}
                  className="relative aspect-[3/4] overflow-hidden rounded-[24px] bg-muted shadow-md"
                >
                  <button type="button" onClick={() => setDetailId(t.id)} className="absolute inset-0 text-left" aria-label={`Se ${t.title}`}>
                    <img src={t.images?.[0] || "/placeholder.svg"} alt="" className="h-full w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/85 to-transparent" />
                    <span className="absolute inset-x-3 bottom-3">
                      <span className="line-clamp-2 text-sm font-extrabold text-white">{t.title}</span>
                      <span className="text-xs text-white/80">hos {t.profiles?.full_name?.split(" ")[0] || "eier"}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(t.id)}
                    aria-label={`Fjern ${t.title} fra likte`}
                    className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm active:scale-90"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} />}
      <LikedSwapWizard open={wizard} onClose={() => setWizard(false)} toys={toys} />
    </div>
  );
};

export default LikedPage;
