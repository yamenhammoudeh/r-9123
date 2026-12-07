import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowRight, Search, Heart, ChevronRight, Sparkles, MessageCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Icon3D, categoryIcon, type Icon3DName } from "@/components/fun/Icon3D";
import { ToyListRow, type RowToy, type RowAction } from "@/components/ToyListRow";
import ListingDetailModal from "@/components/ListingDetailModal";
import { ReadAloudButton } from "@/components/fun/ReadAloudButton";
import { cn } from "@/lib/utils";

const BUBBLES = ["hsl(var(--sun-soft))", "hsl(var(--peach-soft))", "hsl(var(--sky-soft))", "hsl(152 60% 92%)", "hsl(268 80% 95%)"];

const START: { icon: Icon3DName; label: string; to: string }[] = [
  { icon: "heart", label: "Sveip", to: "/sveip" },
  { icon: "camera", label: "Legg ut", to: "/add" },
  { icon: "swap", label: "Bytter", to: "/offers" },
  { icon: "star", label: "Slik gjør du", to: "/hjelp" },
];

/** Home ("Hjem"): light, playful start page in the style of the chosen kids design. */
const HomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [cat, setCat] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [detailAction, setDetailAction] = useState<RowAction | undefined>();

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
        .select("id,title,images,listing_type,condition,location,category,price,user_id,profiles:user_id(full_name)")
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(40);
      if (user?.id) q = q.neq("user_id", user.id);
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
        <div className="flex items-center gap-2.5">
          <img src="/icon-192.png" alt="" className="h-10 w-10 rounded-xl shadow-sm" />
          <h1 className="text-[26px] font-extrabold leading-none tracking-tight">Lekebytte.</h1>
        </div>
        <div className="flex items-center">
          <ReadAloudButton className="hidden min-[390px]:grid" text="Hei! Her kan du bytte leker med andre barn. Trykk på Sveip for å se leker, eller Legg ut for å vise frem din egen leke." />
          <button type="button" aria-label="Søk i alle leker" onClick={() => navigate("/utforsk")} className="grid h-11 w-11 place-items-center rounded-full">
            <Search className="h-6 w-6" />
          </button>
          <button type="button" aria-label="Likte leker" onClick={() => navigate("/likte")} className="grid h-11 w-11 place-items-center rounded-full">
            <Heart className="h-6 w-6" />
          </button>
          <button type="button" aria-label="Meldinger" onClick={() => navigate("/messages")} className="grid h-11 w-11 place-items-center rounded-full">
            <MessageCircle className="h-6 w-6" />
          </button>
        </div>
      </header>

      {/* Category bubbles */}
      <div className="flex gap-4 overflow-x-auto px-5 pb-2 pt-2 [scrollbar-width:none]" role="list" aria-label="Kategorier">
        <button type="button" role="listitem" onClick={() => setCat(null)} className="flex w-16 shrink-0 flex-col items-center gap-1.5" aria-pressed={!cat}>
          <span className={cn("grid h-16 w-16 place-items-center rounded-full transition-colors", !cat ? "bg-primary text-primary-foreground shadow-md" : "bg-muted")}>
            <Sparkles className="h-7 w-7" />
          </span>
          <span className={cn("text-xs", !cat ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}>Alle</span>
        </button>
        {categories.map((c: any, i: number) => {
          const active = cat === c.name;
          return (
            <motion.button key={c.id} type="button" role="listitem" aria-pressed={active} onClick={() => setCat(active ? null : c.name)} whileTap={{ scale: 0.85 }} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 16, delay: Math.min(i, 8) * 0.04 }} className="flex w-16 shrink-0 flex-col items-center gap-1.5">
              <span className={cn("grid h-16 w-16 place-items-center rounded-full transition-all", active && "ring-[3px] ring-primary")} style={{ background: BUBBLES[i % BUBBLES.length] }}>
                <Icon3D name={categoryIcon(c.name, c.emoji)} size={38} />
              </span>
              <span className={cn("line-clamp-1 text-xs", active ? "font-extrabold text-primary" : "font-semibold text-muted-foreground")}>{c.name}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Hero */}
      <section className="relative mt-3 h-[310px] overflow-hidden px-5">
        <motion.span aria-hidden="true" className="absolute -left-20 top-0 h-[330px] w-[330px] rounded-full bg-secondary/80" animate={{ x: [0, 14, 0], y: [0, 10, 0], scale: [1, 1.04, 1] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
        <motion.span aria-hidden="true" className="absolute -right-20 top-10 h-[250px] w-[250px] rounded-full bg-accent/80" animate={{ x: [0, -12, 0], y: [0, -14, 0], scale: [1, 1.06, 1] }} transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }} />
        <div className="relative z-10 flex h-full max-w-[55%] flex-col justify-center pb-6">
          <h2 className="text-[36px] font-extrabold leading-[1.02] tracking-tight">
            Små leker.
            <br />
            Store, glade bytter.
          </h2>
          <p className="mt-3 text-sm text-foreground/80">Bytt leker du ikke bruker med barn i nærheten.</p>
          <button
            type="button"
            onClick={() => navigate("/sveip")}
            className="mt-4 inline-flex h-12 w-fit items-center gap-2 rounded-full bg-primary px-5 text-[15px] font-extrabold text-primary-foreground shadow-lg active:scale-95"
          >
            Finn leker <ArrowRight className="h-5 w-5" />
          </button>
        </div>
        <motion.div
          className="absolute bottom-7 -right-2 z-10 h-40 w-40 overflow-hidden rounded-[16px] border-4 border-card shadow-xl"
          initial={{ rotate: 6, y: 30, opacity: 0 }}
          animate={{ rotate: [6, 3, 6], y: [0, -8, 0], opacity: 1 }}
          transition={{ opacity: { duration: 0.4 }, rotate: { duration: 4, repeat: Infinity, ease: "easeInOut" }, y: { duration: 4, repeat: Infinity, ease: "easeInOut" } }}
        >
          {hero ? <img src={hero.images![0]} alt="" className="h-full w-full object-cover" /> : <Icon3D name="teddy" size={150} />}
        </motion.div>
      </section>

      {/* Start panel (like "Play by age") */}
      <section className="mx-5 mt-5 rounded-[26px] bg-[hsl(var(--peach-soft))] p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold">Kom i gang</h2>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </div>
        <div className="grid grid-cols-4 gap-2">
          {START.map((s) => (
            <motion.button key={s.label} type="button" onClick={() => navigate(s.to)} whileTap={{ scale: 0.88 }} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18, delay: 0.15 + START.indexOf(s) * 0.07 }} className="flex flex-col items-center gap-1.5">
              <motion.span whileHover={{ rotate: [0, -8, 8, 0] }} className="grid h-[68px] w-[68px] place-items-center rounded-full bg-card shadow-sm">
                <Icon3D name={s.icon} size={36} />
              </motion.span>
              <span className="text-center text-xs font-bold leading-tight">{s.label}</span>
            </motion.button>
          ))}
        </div>
      </section>

      {/* New toys */}
      <section className="mx-5 mt-6">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-xl font-extrabold">{cat ? cat : "Nye leker"}</h2>
          <button type="button" onClick={() => navigate("/utforsk")} className="flex min-h-11 items-center gap-1 text-sm font-bold text-primary">
            Se alle <ArrowRight className="h-4 w-4" />
          </button>
        </div>
        {isLoading ? (
          <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="aspect-[5/4] animate-pulse rounded-[14px] bg-muted" />)}</div>
        ) : shown.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">Ingen leker her ennå.</p>
        ) : (
          shown.map((t, i) => <ToyListRow key={t.id} toy={t} index={i} onOpen={() => { setDetailAction(undefined); setDetailId(t.id); }} onAction={(a) => { setDetailAction(a); setDetailId(t.id); }} />)
        )}
      </section>

      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} initialAction={detailAction} />}
    </div>
  );
};

export default HomePage;
