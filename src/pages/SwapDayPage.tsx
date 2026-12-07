import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, formatDistanceToNowStrict } from "date-fns";
import { nb } from "date-fns/locale";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Copy, Eye, Leaf, Loader2, Plus, Printer, Recycle, Share2, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import ListingDetailModal from "@/components/ListingDetailModal";
import { Confetti } from "@/components/fun/Confetti";
import { Mascot } from "@/components/fun/Mascot";
import { Icon3D, categoryIcon } from "@/components/fun/Icon3D";
import { cn } from "@/lib/utils";
import {
  CO2_PER_TOY_KG, WASTE_PER_TOY_KG, closeEndedSwapDays, isOver, sdb, swapDayUrl, type SwapDay, type SwapDayStats,
} from "@/lib/swapDays";

type Toy = { id: string; title: string; images: string[] | null; user_id: string; status: string; category: string };

export default function SwapDayPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);

  const { data: day, isLoading } = useQuery({
    queryKey: ["swap-day", code],
    queryFn: async () => {
      await closeEndedSwapDays();
      const { data } = await sdb.from("swap_days").select("*").eq("join_code", code.toUpperCase()).maybeSingle();
      return (data || null) as SwapDay | null;
    },
  });
  const over = day ? isOver(day) : false;
  const organizer = !!day && user?.id === day.organizer_id;

  const { data: member = false } = useQuery({
    queryKey: ["swap-day-member", day?.id, user?.id],
    enabled: !!day && !!user,
    queryFn: async () => {
      const { data } = await sdb.from("swap_day_members").select("user_id").eq("swap_day_id", day!.id).eq("user_id", user!.id).maybeSingle();
      return !!data;
    },
  });

  const { data: toys = [] } = useQuery({
    queryKey: ["swap-day-toys", day?.id],
    enabled: !!day && !over,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data } = await sdb.from("listings").select("id,title,images,user_id,status,category").eq("swap_day_id", day!.id).eq("status", "active").order("created_at", { ascending: false });
      return (data || []) as Toy[];
    },
  });

  const { data: live } = useQuery({
    queryKey: ["swap-day-live", day?.id],
    enabled: !!day && !over,
    refetchInterval: 30000,
    queryFn: async () => {
      const { data } = await sdb.rpc("swap_day_live_stats", { p_id: day!.id });
      return data as { toys: number; members: number; views: number } | null;
    },
  });

  const join = async () => {
    if (!user) return navigate("/auth");
    setJoining(true);
    const { error } = await sdb.from("swap_day_members").insert({ swap_day_id: day!.id, user_id: user.id });
    setJoining(false);
    if (error && !/duplicate/i.test(error.message)) return toast({ title: "Kunne ikke bli med", description: error.message, variant: "destructive" });
    toast({ title: "Du er med på byttedagen" });
    qc.invalidateQueries({ queryKey: ["swap-day-member"] });
    qc.invalidateQueries({ queryKey: ["swap-day-live"] });
  };

  const openToy = (id: string) => {
    setDetailId(id);
    if (user && day) void sdb.from("swap_day_views").insert({ swap_day_id: day.id, listing_id: id, viewer_id: user.id }).then(() => {}, () => {});
  };

  const endNow = async () => {
    if (!day || !window.confirm("Avslutte byttedagen nå? Lekene skjules og QR-koden viser resultatet.")) return;
    const { error } = await sdb.from("swap_days").update({ ends_at: new Date().toISOString() }).eq("id", day.id);
    if (error) return toast({ title: "Kunne ikke avslutte", description: error.message, variant: "destructive" });
    await closeEndedSwapDays();
    qc.invalidateQueries({ queryKey: ["swap-day", code] });
  };

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;

  return (
    <div className="min-h-screen bg-muted/40 pb-[calc(var(--app-nav-space,0px)+24px)]">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur print:hidden">
        <button type="button" aria-label="Tilbake" onClick={() => navigate(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="min-w-0 truncate text-lg font-extrabold">{day ? day.title : "Byttedag"}</h1>
      </header>

      {!day ? (
        <div className="mx-auto max-w-xl px-6 pt-16 text-center">
          <Mascot size={110} mood="wow" />
          <h2 className="mt-4 text-xl font-extrabold">Fant ikke byttedagen</h2>
          <p className="mt-1 text-sm text-muted-foreground">Sjekk koden og prøv igjen.</p>
          <Button onClick={() => navigate("/byttedag")} className="mt-5 h-12 rounded-[12px] px-6 font-bold">Skriv inn kode</Button>
        </div>
      ) : over ? (
        <StatsView day={day} />
      ) : (
        <div className="mx-auto max-w-xl space-y-4 px-4 pt-4">
          {/* About the day */}
          <section className="overflow-hidden rounded-[16px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
            <div className="flex items-center gap-3 bg-[hsl(var(--sun-soft))] px-4 py-3">
              <span className="text-3xl" aria-hidden="true">🏫</span>
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-extrabold">{day.school_name}</span>
                <span className="block text-sm text-foreground/70">{day.audience === "class" && day.class_name ? `Klasse ${day.class_name}` : "Hele skolen"}</span>
              </span>
            </div>
            <div className="space-y-2 p-4">
              <p className="text-[15px] font-bold first-letter:uppercase">{format(new Date(day.event_date), "EEEE d. MMMM", { locale: nb })}</p>
              <p className="text-sm text-muted-foreground">Åpen i {formatDistanceToNowStrict(new Date(day.ends_at), { locale: nb })} til</p>
              {day.description && <p className="rounded-[10px] bg-muted/70 px-3 py-2 text-sm">{day.description}</p>}
            </div>
            <dl className="grid grid-cols-3 border-t border-border/70 text-center">
              <LiveStat label="Barn med" value={live?.members ?? 0} />
              <LiveStat label="Leker" value={live?.toys ?? toys.length} />
              <LiveStat label="Visninger" value={live?.views ?? 0} />
            </dl>
          </section>

          {organizer && <OrganizerQR day={day} onEnd={endNow} />}

          {!organizer && (
            member ? (
              <Button onClick={() => navigate(`/add?byttedag=${day.id}`)} className="h-14 w-full rounded-[14px] text-base font-extrabold">
                <Plus className="mr-2 h-5 w-5" strokeWidth={3} /> Legg ut en leke til byttedagen
              </Button>
            ) : (
              <section className="rounded-[16px] bg-card p-4 text-center shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
                <Mascot size={90} mood="wave" />
                <h2 className="mt-2 text-lg font-extrabold">Vil du være med?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Legg ut leker du vil bytte, se hva de andre har, og ta lekene med på skolen.</p>
                <Button onClick={join} disabled={joining} className="mt-4 h-12 w-full rounded-[12px] text-base font-extrabold">
                  {joining ? <Loader2 className="h-5 w-5 animate-spin" /> : user ? "Bli med på byttedagen" : "Logg inn for å bli med"}
                </Button>
              </section>
            )
          )}

          {/* Toys of the day */}
          <section aria-label="Leker på byttedagen">
            <h2 className="mb-2 px-1 text-[13px] font-semibold text-muted-foreground">Leker på byttedagen</h2>
            {toys.length === 0 ? (
              <p className="rounded-[12px] bg-card p-4 text-sm text-muted-foreground">Ingen leker ennå. Bli den første.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {toys.map((t) => (
                  <button key={t.id} type="button" onClick={() => openToy(t.id)}
                    className="overflow-hidden rounded-[14px] bg-card text-left shadow-[0_1px_2px_rgba(16,24,48,0.06),0_6px_16px_-8px_rgba(16,24,48,0.14)] ring-1 ring-black/[0.05] active:scale-[0.98]">
                    <span className="block aspect-square bg-muted">
                      {t.images?.[0] && <img src={t.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />}
                    </span>
                    <span className="block truncate px-2.5 py-2 text-sm font-semibold">{t.title}</span>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {detailId && <ListingDetailModal open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} listingId={detailId} />}
    </div>
  );
}

function LiveStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="px-2 py-3">
      <dd className="text-xl font-extrabold tabular-nums">{value}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
  );
}

function OrganizerQR({ day, onEnd }: { day: SwapDay; onEnd: () => void }) {
  const url = swapDayUrl(day.join_code);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: day.title, text: `Bli med på ${day.title}`, url });
      else { await navigator.clipboard.writeText(url); toast({ title: "Lenken er kopiert" }); }
    } catch { /* cancelled */ }
  };
  return (
    <section className="rounded-[16px] bg-card p-4 text-center shadow-[0_1px_2px_rgba(16,24,48,0.06)] print:shadow-none">
      <p className="text-sm font-semibold text-muted-foreground print:text-base">Skann for å bli med</p>
      <div className="mx-auto mt-3 w-fit rounded-[16px] bg-white p-4 ring-1 ring-black/[0.06]">
        <QRCodeSVG value={url} size={220} level="M" includeMargin={false} />
      </div>
      <p className="mt-3 text-xs text-muted-foreground">eller skriv koden i appen</p>
      <p className="font-mono text-3xl font-extrabold tracking-[0.2em]">{day.join_code}</p>
      <div className="mt-4 grid grid-cols-3 gap-2 print:hidden">
        <Button variant="outline" onClick={share} className="h-11 rounded-[12px] font-bold"><Share2 className="mr-1.5 h-4 w-4" />Del</Button>
        <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(url); toast({ title: "Lenken er kopiert" }); }} className="h-11 rounded-[12px] font-bold"><Copy className="mr-1.5 h-4 w-4" />Kopier</Button>
        <Button variant="outline" onClick={() => window.print()} className="h-11 rounded-[12px] font-bold"><Printer className="mr-1.5 h-4 w-4" />Skriv ut</Button>
      </div>
      <button type="button" onClick={onEnd} className="mt-3 w-full py-2 text-sm font-semibold text-destructive print:hidden">Avslutt byttedagen nå</button>
    </section>
  );
}

/** Counts up from 0 to the target once. */
function useCountUp(target: number, ms = 1400) {
  const [v, setV] = useState(0);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || target === 0) { setV(target); return; }
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function StatsView({ day }: { day: SwapDay }) {
  const s: SwapDayStats = { toys: 0, swapped: 0, members: 0, posters: 0, views: 0, value: 0, categories: {}, ...(day.stats || {}) };
  const swapped = useCountUp(s.swapped);
  const co2 = Math.round(s.swapped * CO2_PER_TOY_KG);
  const waste = Math.round(s.swapped * WASTE_PER_TOY_KG * 10) / 10;
  const carKm = Math.round(co2 / 0.12);
  const cats = Object.entries(s.categories || {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxCat = Math.max(1, ...cats.map(([, n]) => n));

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 pt-4">
      {s.swapped > 0 && <Confetti pieces={80} />}

      {/* The big number */}
      <section className="relative overflow-hidden rounded-[20px] bg-[hsl(var(--sky-soft))] px-5 pb-6 pt-5 text-center">
        <span aria-hidden="true" className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-secondary/60" />
        <span aria-hidden="true" className="absolute -bottom-12 -right-8 h-44 w-44 rounded-full bg-accent/60" />
        <div className="relative">
          <p className="text-sm font-semibold text-foreground/70">{day.school_name}{day.audience === "class" && day.class_name ? ` · ${day.class_name}` : ""}</p>
          <p className="text-xs first-letter:uppercase text-foreground/60">{format(new Date(day.event_date), "EEEE d. MMMM yyyy", { locale: nb })}</p>
          <div className="mt-3 flex items-center justify-center gap-2">
            <Icon3D name="teddy" size={52} />
            <span className="text-[72px] font-extrabold leading-none tabular-nums">{swapped}</span>
            <Icon3D name="car" size={52} />
          </div>
          <p className="mt-1 text-lg font-extrabold">{s.swapped === 1 ? "leke fikk et nytt hjem" : "leker fikk et nytt hjem"}</p>
          <p className="mt-1 text-sm text-foreground/70">Byttedagen er ferdig. Takk for at dere var med.</p>
        </div>
      </section>

      {/* Planet */}
      <section className="grid grid-cols-2 gap-2.5">
        <BigStat icon={<Leaf className="h-5 w-5" />} tone="bg-success/12 text-success" value={`ca. ${co2} kg`} label="mindre CO₂" hint={carKm > 0 ? `som ${carKm} km med bil` : undefined} />
        <BigStat icon={<Recycle className="h-5 w-5" />} tone="bg-primary/10 text-primary" value={`ca. ${waste.toLocaleString("nb-NO")} kg`} label="mindre søppel" hint="leker som ikke ble kastet" />
      </section>

      {/* People and toys */}
      <section className="grid grid-cols-3 gap-2.5">
        <SmallStat icon={<Users className="h-4 w-4" />} value={s.members} label="barn deltok" />
        <SmallStat icon={<Icon3D name="gift" size={18} />} value={s.toys} label="leker lagt ut" />
        <SmallStat icon={<Eye className="h-4 w-4" />} value={s.views} label="visninger" />
      </section>

      {cats.length > 0 && (
        <section className="rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
          <h2 className="mb-3 text-[15px] font-extrabold">Mest populært</h2>
          <ul className="space-y-2.5">
            {cats.map(([name, n]) => (
              <li key={name} className="flex items-center gap-3">
                <Icon3D name={categoryIcon(name)} size={26} />
                <span className="w-24 shrink-0 truncate text-sm font-semibold">{name}</span>
                <span className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full bg-primary" style={{ width: `${(n / maxCat) * 100}%` }} />
                </span>
                <span className="w-6 text-right text-sm font-bold tabular-nums">{n}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Why it matters */}
      <section className="rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
        <h2 className="text-[15px] font-extrabold">Hvorfor bytte?</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Hver leke som får et nytt hjem, er en leke som ikke må lages på nytt og ikke havner i søpla. Når mange gjør det sammen, blir det mye mindre kjøp-og-kast. Lag gjerne en ny byttedag neste semester.
        </p>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Miljøtallene er grove anslag: ca. {CO2_PER_TOY_KG} kg CO₂ og {WASTE_PER_TOY_KG.toLocaleString("nb-NO")} kg søppel spart per byttet leke, og 0,12 kg CO₂ per km med bil.
        </p>
      </section>
    </div>
  );
}

function BigStat({ icon, tone, value, label, hint }: { icon: React.ReactNode; tone: string; value: string; label: string; hint?: string }) {
  return (
    <div className="rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
      <span className={cn("grid h-9 w-9 place-items-center rounded-[10px]", tone)}>{icon}</span>
      <p className="mt-3 text-2xl font-extrabold tabular-nums">{value}</p>
      <p className="text-sm font-semibold">{label}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function SmallStat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  const v = useCountUp(value);
  return (
    <div className="rounded-[14px] bg-card p-3 text-center shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
      <span className="mx-auto grid h-7 w-7 place-items-center text-muted-foreground">{icon}</span>
      <p className="mt-1 text-xl font-extrabold tabular-nums">{v}</p>
      <p className="text-[11px] leading-tight text-muted-foreground">{label}</p>
    </div>
  );
}
