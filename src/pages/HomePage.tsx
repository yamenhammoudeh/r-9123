import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Search, LayoutGrid, UserRound, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Icon3D, categoryIcon } from "@/components/fun/Icon3D";
import { type RowToy, type RowAction } from "@/components/ToyListRow";
import ToyFeedCard from "@/components/ToyFeedCard";
import ListingDetailModal from "@/components/ListingDetailModal";
import { ReadAloudButton } from "@/components/fun/ReadAloudButton";
import { cn } from "@/lib/utils";

const BUBBLES = ["hsl(var(--sun-soft))", "hsl(var(--peach-soft))", "hsl(var(--sky-soft))", "hsl(152 60% 92%)", "hsl(268 80% 95%)"];

/** Home ("Hjem"): light, playful start page in the style of the chosen kids design. */
const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cat, setCat] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailAction, setDetailAction] = useState<RowAction | undefined>();

  const { data: profileAvatar } = useQuery({
    queryKey: ["my-avatar", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("avatar_url").eq("id", user!.id).maybeSingle();
      return (data?.avatar_url as string | null) || null;
    },
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const { data, error } = await supabase.from("categories").select("*").order("display_order", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  const { data: toys = [], isLoading } = useQuery({
    queryKey: ["home-toys", user?.id],
    queryFn: async () => {
      let q = supabase
        .from("listings")
        .select("*, profiles:user_id(id, full_name, avatar_url, location)")
        .is("swap_day_id" as any, null)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(40);
      const { data, error } = await q;
      if (error) throw error;
      return (data || []) as unknown as (RowToy & { user_id: string })[];
    },
  });

  const shown = (cat ? toys.filter((t) => (t.category || "").toLowerCase() === cat.toLowerCase()) : toys).slice(0, 8);
  const hero = toys.find((t) => t.images?.[0]);

  return (
    <div className="min-h-screen bg-background pb-6">
      {/* Header */}
      <header className="flex items-center justify-between px-5 pb-2 pt-3">
        <div className="flex min-w-0 items-center gap-2">
          <img src="/icon-192.png" alt="" className="h-8 w-8 rounded-[10px]" />
          <h1 className="text-[20px] font-extrabold leading-none tracking-tight">Lekebytte</h1>
        </div>
        <div className="flex items-center">
          <button type="button" aria-label="Søk i alle leker" onClick={() => navigate("/utforsk")} className="grid h-10 w-10 place-items-center rounded-full">
            <Search className="h-6 w-6" />
          </button>
          <ReadAloudButton className="h-10 w-10" text="Hei! Her kan du bytte leker med andre barn. Trykk på Sveip for å se leker, eller Legg ut for å vise frem din egen leke." />
          <button type="button" aria-label="Innstillinger" onClick={() => navigate("/innstillinger")} className="grid h-10 w-10 place-items-center rounded-full">
            <Settings className="h-6 w-6" />
          </button>
          <button type="button" aria-label="Meg – mine leker og profil" onClick={() => navigate(user ? "/my-listings" : "/auth")} className="grid h-10 w-10 place-items-center rounded-full">
            <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-[hsl(var(--sky-soft))] text-sm font-extrabold ring-1 ring-black/[0.08]">
              {profileAvatar ? <img src={profileAvatar} alt="" className="h-full w-full object-cover" /> : <UserRound className="h-5 w-5" />}
            </span>
          </button>
        </div>
      </header>

      {/* Category bubbles */}
      <div className="flex gap-4 overflow-x-auto px-5 pb-2 pt-2 [scrollbar-width:none]" role="list" aria-label="Kategorier">
        <button type="button" role="listitem" onClick={() => setCat(null)} className="flex w-16 shrink-0 flex-col items-center gap-1.5" aria-pressed={!cat}>
          <span className={cn("grid h-16 w-16 place-items-center rounded-full transition-colors", !cat ? "bg-primary text-primary-foreground" : "bg-muted text-foreground/70")}>
            <LayoutGrid className="h-6 w-6" />
          </span>
          <span className={cn("text-xs", !cat ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}>Alle</span>
        </button>
        {categories.map((c: any, i: number) => {
          const active = cat === c.name;
          return (
            <motion.button key={c.id} type="button" role="listitem" aria-pressed={active} onClick={() => setCat(active ? null : c.name)} whileTap={{ scale: 0.94 }} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1], delay: Math.min(i, 8) * 0.03 }} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
              <span className={cn("grid h-16 w-16 place-items-center rounded-full transition-shadow", active && "ring-[3px] ring-primary")} style={{ background: BUBBLES[i % BUBBLES.length] }}>
                <Icon3D name={categoryIcon(c.name, c.emoji)} size={38} />
              </span>
              <span className={cn("line-clamp-1 text-xs", active ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}>{c.name}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Hero */}
      <section className="relative mt-3 h-[310px] overflow-hidden px-5">
        <span aria-hidden="true" className="absolute -left-20 top-0 h-[330px] w-[330px] rounded-full bg-secondary/80" />
        <span aria-hidden="true" className="absolute -right-20 top-10 h-[250px] w-[250px] rounded-full bg-accent/80" />
        <div className="relative z-10 flex h-full max-w-[55%] flex-col justify-center pb-6">
          <h2 className="text-[36px] font-extrabold leading-[1.02] tracking-tight">
            Små leker.
            <br />
            Store, glade bytter.
          </h2>
          <p className="mt-3 text-[15px] leading-snug text-foreground/80">Bytt leker du ikke bruker med barn i nærheten.</p>
          <button
            type="button"
            onClick={() => navigate("/sveip")}
            className="mt-5 inline-flex h-12 w-fit items-center gap-2 rounded-[12px] bg-primary px-5 text-[15px] font-extrabold text-primary-foreground transition-transform active:scale-[0.97]"
          >
            Finn leker <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        <motion.div
          className="absolute bottom-8 -right-2 z-10 h-40 w-40 overflow-hidden rounded-[16px] border-4 border-card shadow-[0_2px_4px_rgba(16,24,48,0.08),0_16px_32px_-12px_rgba(16,24,48,0.35)]"
          initial={{ rotate: 5, y: 12, opacity: 0 }}
          animate={{ rotate: 5, y: 0, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.32, 0.72, 0, 1] }}
        >
          {hero ? <img src={hero.images![0]} alt="" className="h-full w-full object-cover" /> : <Icon3D name="teddy" size={150} />}
        </motion.div>
      </section>

      {/* New toys */}
      <section className="mx-2 mt-6">
        <div className="mb-2 flex items-center justify-between px-3">
          <h2 className="text-xl font-extrabold">{cat ? cat : "Nye leker"}</h2>
          <button type="button" onClick={() => navigate("/utforsk")} className="flex min-h-11 items-center gap-1 text-sm font-bold text-primary">
            Se alle <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {isLoading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] rounded-[16px] bg-muted" />)}</div>
        ) : shown.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Ingen leker her ennå.</p>
        ) : (
          <div className="space-y-3">
            {shown.map((t) => <ToyFeedCard key={t.id} listing={t} onClick={() => { setDetailAction(undefined); setDetailId(t.id); }} />)}
          </div>
        )}
      </section>

      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} initialAction={detailAction} />}
    </div>
  );
};

export default HomePage;
