import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronRight, Loader2, LocateFixed, Map as MapIcon, Search, School, X } from "lucide-react";
import { SchoolBrowser } from "@/components/SchoolBrowser";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

/**
 * Choose your school. Schools come from OpenStreetMap (all Norwegian primary and lower
 * secondary schools are mapped there): nearest ones by GPS, or search by name.
 */
type SchoolHit = { id: string; name: string; address: string; km?: number };

const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];
const NOMINATIM = "https://nominatim.openstreetmap.org/search";
// Leave out schools that are not for children 6–16 (upper secondary, universities, kindergartens).
const NOT_CHILD_SCHOOL = /videregående|vgs|universitet|høgskole|folkehøgskole|barnehage|kulturskole|trafikkskole|kjøreskole|fagskole/i;

const distKm = (a: [number, number], b: [number, number]) => {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b[0] - a[0]) * r, dLon = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
};

async function nearestSchools(lat: number, lon: number): Promise<SchoolHit[]> {
  const q = `[out:json][timeout:20];(nwr["amenity"="school"](around:6000,${lat},${lon}););out center tags 60;`;
  let json: any = null;
  for (const url of OVERPASS) {
    try {
      const resp = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(6000) });
      if (resp.ok) { json = await resp.json(); break; }
    } catch { /* try the next server */ }
  }
  if (!json) {
    // Last resort: Nominatim within a box around the child.
    const d = 0.06;
    const params = new URLSearchParams({ q: "skole", countrycodes: "no", format: "jsonv2", addressdetails: "1", limit: "20", bounded: "1",
      viewbox: `${lon - d * 2},${lat + d},${lon + d * 2},${lat - d}`, "accept-language": "nb" });
    const rows = await fetch(`${NOMINATIM}?${params}`).then((x) => x.json());
    json = { elements: rows.filter((x: any) => x.type === "school").map((x: any) => ({ type: x.osm_type, id: x.osm_id, lat: +x.lat, lon: +x.lon,
      tags: { name: x.name, "addr:street": x.address?.road, "addr:housenumber": x.address?.house_number, "addr:postcode": x.address?.postcode, "addr:city": x.address?.city || x.address?.town || x.address?.village } })) };
  }
  return (json.elements || [])
    .map((e: any) => {
      const t = e.tags || {};
      const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
      const street = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
      const place = [t["addr:postcode"], t["addr:city"]].filter(Boolean).join(" ");
      return {
        id: `${e.type}/${e.id}`,
        name: t.name as string,
        address: [street, place].filter(Boolean).join(", "),
        km: la && lo ? distKm([lat, lon], [la, lo]) : undefined,
      };
    })
    .filter((s: SchoolHit) => s.name && !NOT_CHILD_SCHOOL.test(s.name))
    .sort((a: SchoolHit, b: SchoolHit) => (a.km ?? 99) - (b.km ?? 99))
    .slice(0, 12);
}

async function searchSchools(text: string): Promise<SchoolHit[]> {
  const params = new URLSearchParams({
    q: /skole/i.test(text) ? text : `${text} skole`,
    countrycodes: "no", format: "jsonv2", addressdetails: "1", limit: "15", "accept-language": "nb",
  });
  const resp = await fetch(`${NOMINATIM}?${params}`);
  if (!resp.ok) throw new Error("Søket feilet");
  const rows = await resp.json();
  return rows
    .filter((r: any) => r.type === "school" || r.category === "amenity" && r.type === "school")
    .map((r: any) => {
      const a = r.address || {};
      const street = [a.road, a.house_number].filter(Boolean).join(" ");
      const place = [a.postcode, a.city || a.town || a.village || a.municipality].filter(Boolean).join(" ");
      return { id: `${r.osm_type}/${r.osm_id}`, name: r.name || String(r.display_name).split(",")[0], address: [street, place].filter(Boolean).join(", ") };
    })
    .filter((s: SchoolHit) => !NOT_CHILD_SCHOOL.test(s.name));
}

export default function SchoolPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const [hits, setHits] = useState<SchoolHit[] | null>(null);
  const [busy, setBusy] = useState<"gps" | "search" | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [mode, setMode] = useState<"near" | "search" | "browse">("near");
  const timer = useRef<number>();

  const { data: profile } = useQuery({
    queryKey: ["school-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("school_name, school_address").eq("id", user!.id).maybeSingle();
      return data;
    },
  });

  const findNear = () => {
    if (!navigator.geolocation) return toast({ title: "Telefonen kan ikke finne stedet ditt", variant: "destructive" });
    setBusy("gps");
    setMode("near");
    setText("");
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          setHits(await nearestSchools(pos.coords.latitude, pos.coords.longitude));
        } catch (e) {
          toast({ title: e instanceof Error ? e.message : "Noe gikk galt", variant: "destructive" });
        } finally {
          setBusy(null);
        }
      },
      () => {
        setBusy(null);
        toast({ title: "Fikk ikke tilgang til stedet ditt", description: "Søk etter skolen i stedet" });
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  // Search as you type (Nominatim asks for at most one request per second).
  useEffect(() => {
    window.clearTimeout(timer.current);
    if (text.trim().length < 3) return;
    timer.current = window.setTimeout(async () => {
      setBusy("search");
      setMode("search");
      try {
        setHits(await searchSchools(text.trim()));
      } catch {
        setHits([]);
      } finally {
        setBusy(null);
      }
    }, 700);
    return () => window.clearTimeout(timer.current);
  }, [text]);

  const choose = async (s: SchoolHit | null) => {
    if (!user) return navigate("/auth");
    setSaving(s?.id || "none");
    const { error } = await supabase.from("profiles").update({ school_name: s?.name || null, school_address: s ? s.address || s.name : null }).eq("id", user.id);
    setSaving(null);
    if (error) return toast({ title: "Kunne ikke lagre", description: error.message, variant: "destructive" });
    qc.invalidateQueries({ queryKey: ["school-profile"] });
    qc.invalidateQueries({ queryKey: ["settings-profile"] });
    toast({ title: s ? `${s.name} er lagret` : "Skolen er fjernet" });
    if (s) navigate(-1);
  };

  return (
    <div className="min-h-screen bg-muted/40 pb-[calc(var(--app-nav-space,0px)+24px)]">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur">
        <button type="button" aria-label="Tilbake" onClick={() => navigate(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-extrabold">Skole</h1>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-4">
        <section className="rounded-[12px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
          <p className="text-[15px] font-semibold">Hvilken skole går du på?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Går dere på samme skole, kan dere ta lekene med i sekken og bytte der. Skolen vises bare som navn.
          </p>
          {profile?.school_name && (
            <div className="mt-3 flex items-center gap-3 rounded-[10px] bg-primary/5 px-3 py-2.5 ring-1 ring-primary/20">
              <School className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{profile.school_name}</span>
                {profile.school_address && profile.school_address !== profile.school_name && <span className="block truncate text-xs text-muted-foreground">{profile.school_address}</span>}
              </span>
              <button type="button" onClick={() => choose(null)} aria-label="Fjern skole" className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground active:bg-muted">
                {saving === "none" ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
              </button>
            </div>
          )}
        </section>

        <button type="button" onClick={findNear} disabled={busy === "gps"}
          className="flex h-14 w-full items-center justify-center gap-2 rounded-[12px] bg-primary text-base font-extrabold text-primary-foreground shadow-sm active:scale-[0.98] disabled:opacity-70">
          {busy === "gps" ? <Loader2 className="h-5 w-5 animate-spin" /> : <LocateFixed className="h-5 w-5" />}
          {busy === "gps" ? "Finner skoler nær deg" : "Finn skoler nær meg"}
        </button>

        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Eller søk, f.eks. Figgjo skole"
            className="h-12 rounded-[12px] bg-card pl-11 text-base" aria-label="Søk etter skole" />
          {busy === "search" && <Loader2 className="absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
        </div>

        <button type="button" onClick={() => { setMode(mode === "browse" ? "near" : "browse"); setText(""); }}
          aria-expanded={mode === "browse"}
          className="flex min-h-[52px] w-full items-center gap-3 rounded-[12px] bg-card px-4 py-2 text-left shadow-[0_1px_2px_rgba(16,24,48,0.06)] active:bg-muted">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-muted text-foreground/80"><MapIcon className="h-[18px] w-[18px]" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold">Bla gjennom</span>
            <span className="block text-xs text-muted-foreground">Velg fylke, så kommune, så skole</span>
          </span>
          <ChevronRight className={cn("h-5 w-5 shrink-0 text-muted-foreground/70 transition-transform", mode === "browse" && "rotate-90")} />
        </button>

        {mode === "browse" && <SchoolBrowser current={profile?.school_name} saving={saving} onPick={choose} />}

        {hits && mode !== "browse" && (
          <section aria-label="Skoler">
            <h2 className="mb-1.5 px-1 text-[13px] font-semibold text-muted-foreground">{mode === "near" ? "Nærmest deg" : "Treff"}</h2>
            {hits.length === 0 ? (
              <p className="rounded-[12px] bg-card p-4 text-sm text-muted-foreground">Fant ingen skoler. Prøv et annet navn eller sted.</p>
            ) : (
              <ul className="divide-y divide-border/70 overflow-hidden rounded-[12px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
                {hits.map((s) => {
                  const mine = profile?.school_name === s.name;
                  return (
                    <li key={s.id}>
                      <button type="button" onClick={() => choose(s)} disabled={!!saving}
                        className={cn("flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left transition-colors active:bg-muted", mine && "bg-primary/5")}>
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[8px] bg-muted text-foreground/80">
                          <School className="h-[18px] w-[18px]" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[15px] font-semibold">{s.name}</span>
                          {s.address && <span className="block truncate text-xs text-muted-foreground">{s.address}</span>}
                        </span>
                        {s.km != null && <span className="text-sm text-muted-foreground tabular-nums">{s.km < 1 ? `${Math.round(s.km * 1000)} m` : `${s.km.toFixed(1)} km`}</span>}
                        {saving === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : mine && <Check className="h-5 w-5 text-primary" strokeWidth={3} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
