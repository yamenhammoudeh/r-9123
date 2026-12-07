import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronRight, Loader2, School } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Browse county → municipality → school. Counties and municipalities come from Kartverket,
 * schools from Udir's national school register (NSR): only active primary and lower secondary schools.
 */
type Kommune = { nr: string; navn: string };
type Fylke = { nr: string; navn: string; kommuner: Kommune[] };
export type BrowsedSchool = { id: string; name: string; address: string };

const byName = (a: { navn: string }, b: { navn: string }) => a.navn.localeCompare(b.navn, "nb");

async function fetchFylker(): Promise<Fylke[]> {
  const rows = await fetch("https://api.kartverket.no/kommuneinfo/v1/fylkerkommuner").then((r) => {
    if (!r.ok) throw new Error("Fant ikke fylkene");
    return r.json();
  });
  return rows
    .map((f: any) => ({
      nr: f.fylkesnummer,
      navn: f.fylkesnavn,
      kommuner: (f.kommuner || []).map((k: any) => ({ nr: k.kommunenummer, navn: k.kommunenavnNorsk || k.kommunenavn })).sort(byName),
    }))
    .sort(byName);
}

async function fetchSchools(kommunenr: string): Promise<{ id: string; navn: string }[]> {
  const rows = await fetch(`https://data-nsr.udir.no/v3/enheter/kommune/${kommunenr}`).then((r) => {
    if (!r.ok) throw new Error("Fant ikke skolene");
    return r.json();
  });
  return rows
    .filter((e: any) => e.ErAktiv && e.ErSkole && e.ErGrunnskole)
    .map((e: any) => ({ id: `nsr/${e.Orgnr}`, navn: String(e.Navn).trim() }))
    .sort(byName);
}

export function SchoolBrowser({ current, saving, onPick }: { current?: string | null; saving: string | null; onPick: (s: BrowsedSchool) => void }) {
  const [fylke, setFylke] = useState<Fylke | null>(null);
  const [kommune, setKommune] = useState<Kommune | null>(null);
  const [filter, setFilter] = useState("");

  const fylker = useQuery({ queryKey: ["nsr-fylker"], queryFn: fetchFylker, staleTime: 24 * 3600_000 });
  const schools = useQuery({
    queryKey: ["nsr-skoler", kommune?.nr],
    queryFn: () => fetchSchools(kommune!.nr),
    enabled: !!kommune,
    staleTime: 24 * 3600_000,
  });

  const level = kommune ? "school" : fylke ? "kommune" : "fylke";
  const items = useMemo(() => {
    const list: { key: string; navn: string }[] =
      level === "fylke" ? (fylker.data || []).map((f) => ({ key: f.nr, navn: f.navn }))
      : level === "kommune" ? (fylke?.kommuner || []).map((k) => ({ key: k.nr, navn: k.navn }))
      : (schools.data || []).map((s) => ({ key: s.id, navn: s.navn }));
    const q = filter.trim().toLowerCase();
    return q ? list.filter((i) => i.navn.toLowerCase().includes(q)) : list;
  }, [level, fylker.data, fylke, schools.data, filter]);

  const loading = level === "fylke" ? fylker.isLoading : level === "school" ? schools.isLoading : false;
  const failed = level === "fylke" ? fylker.isError : level === "school" ? schools.isError : false;

  const go = (key: string, navn: string) => {
    setFilter("");
    if (level === "fylke") setFylke(fylker.data!.find((f) => f.nr === key) || null);
    else if (level === "kommune") setKommune(fylke!.kommuner.find((k) => k.nr === key) || null);
    else onPick({ id: key, name: navn, address: kommune?.navn || "" });
  };

  const crumbs = [
    { label: "Alle fylker", onClick: () => { setFylke(null); setKommune(null); setFilter(""); }, active: level === "fylke" },
    ...(fylke ? [{ label: fylke.navn, onClick: () => { setKommune(null); setFilter(""); }, active: level === "kommune" }] : []),
    ...(kommune ? [{ label: kommune.navn, onClick: () => {}, active: true }] : []),
  ];

  return (
    <section aria-label="Bla gjennom skoler" className="space-y-2">
      <nav aria-label="Hvor du er" className="flex flex-wrap items-center gap-1 px-1 text-[13px]">
        {crumbs.map((c, i) => (
          <span key={c.label} className="flex items-center gap-1">
            {i > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />}
            <button type="button" onClick={c.onClick} disabled={c.active}
              className={cn("rounded-md px-1 py-0.5 font-semibold", c.active ? "text-foreground" : "text-primary active:bg-primary/10")}>
              {c.label}
            </button>
          </span>
        ))}
      </nav>

      {(level !== "fylke" || items.length > 8) && (
        <Input value={filter} onChange={(e) => setFilter(e.target.value)}
          placeholder={level === "school" ? "Filtrer skoler" : level === "kommune" ? "Filtrer kommuner" : "Filtrer fylker"}
          className="h-11 rounded-[10px] bg-card text-base" aria-label="Filtrer listen" />
      )}

      {loading ? (
        <div className="flex items-center gap-2 rounded-[12px] bg-card p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Henter …</div>
      ) : failed ? (
        <p className="rounded-[12px] bg-card p-4 text-sm text-muted-foreground">Fikk ikke hentet listen. Prøv igjen litt senere, eller søk på navn.</p>
      ) : items.length === 0 ? (
        <p className="rounded-[12px] bg-card p-4 text-sm text-muted-foreground">{level === "school" ? "Fant ingen barne- eller ungdomsskoler her." : "Ingen treff."}</p>
      ) : (
        <ul className="max-h-[52vh] divide-y divide-border/70 overflow-y-auto rounded-[12px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
          {items.map((i) => {
            const mine = level === "school" && current === i.navn;
            return (
              <li key={i.key}>
                <button type="button" onClick={() => go(i.key, i.navn)} disabled={level === "school" && !!saving}
                  className={cn("flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:bg-muted", mine && "bg-primary/5")}>
                  {level === "school" && (
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-muted text-foreground/80">
                      <School className="h-[18px] w-[18px]" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{i.navn}</span>
                  {level === "school"
                    ? saving === i.key ? <Loader2 className="h-4 w-4 animate-spin" /> : mine && <Check className="h-5 w-5 text-primary" strokeWidth={3} />
                    : <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/70" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {level === "school" && schools.data && (
        <p className="px-1 text-xs text-muted-foreground tabular-nums">{schools.data.length} barne- og ungdomsskoler i {kommune?.navn}</p>
      )}
    </section>
  );
}
