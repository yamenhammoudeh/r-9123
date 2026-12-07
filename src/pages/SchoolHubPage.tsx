import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { nb } from "date-fns/locale";
import { ArrowLeft, ChevronRight, Loader2, Plus, QrCode, School, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { SchoolBrowser } from "@/components/SchoolBrowser";
import { Icon3D } from "@/components/fun/Icon3D";
import { cn } from "@/lib/utils";
import { closeEndedSwapDays, isOver, newJoinCode, sdb, type SchoolAccount, type SwapDay } from "@/lib/swapDays";

const ROLES = ["Lærer", "Rektor", "SFO", "Annet"];

const nextWeekday = () => {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
  return format(d, "yyyy-MM-dd");
};

export default function SchoolHubPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: account, isLoading } = useQuery({
    queryKey: ["school-account", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await sdb.from("school_accounts").select("*").eq("user_id", user!.id).maybeSingle();
      return (data || null) as SchoolAccount | null;
    },
  });

  const { data: days = [] } = useQuery({
    queryKey: ["my-swap-days", user?.id],
    enabled: !!account,
    queryFn: async () => {
      await closeEndedSwapDays();
      const { data } = await sdb.from("swap_days").select("*").eq("organizer_id", user!.id).order("event_date", { ascending: false });
      return (data || []) as SwapDay[];
    },
  });

  return (
    <div className="min-h-screen bg-muted/40 pb-[calc(var(--app-nav-space,0px)+24px)]">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur">
        <button type="button" aria-label="Tilbake" onClick={() => navigate(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-extrabold">For skoler</h1>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-4">
        {!user ? (
          <Intro>
            <Button onClick={() => navigate("/auth")} className="mt-4 h-12 w-full rounded-[12px] font-extrabold">Logg inn for å starte</Button>
          </Intro>
        ) : isLoading ? (
          <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Henter …</div>
        ) : !account ? (
          <>
            <Intro />
            <RegisterSchool userId={user.id} onDone={() => qc.invalidateQueries({ queryKey: ["school-account"] })} />
          </>
        ) : (
          <>
            <section className="flex items-center gap-3 rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-[hsl(var(--sun-soft))]"><School className="h-6 w-6" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[17px] font-extrabold">{account.school_name}</span>
                <span className="block text-sm text-muted-foreground">{[account.contact_name, account.contact_role].filter(Boolean).join(" · ") || "Skolekonto"}</span>
              </span>
            </section>

            <CreateSwapDay account={account} userId={user.id} onCreated={(code) => { qc.invalidateQueries({ queryKey: ["my-swap-days"] }); navigate(`/byttedag/${code}`); }} />

            <section aria-label="Byttedager">
              <h2 className="mb-1.5 px-1 text-[13px] font-semibold text-muted-foreground">Byttedager</h2>
              {days.length === 0 ? (
                <p className="rounded-[12px] bg-card p-4 text-sm text-muted-foreground">Ingen byttedager ennå. Lag den første over.</p>
              ) : (
                <ul className="divide-y divide-border/70 overflow-hidden rounded-[12px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
                  {days.map((d) => {
                    const over = isOver(d);
                    return (
                      <li key={d.id}>
                        <button type="button" onClick={() => navigate(`/byttedag/${d.join_code}`)} className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2.5 text-left active:bg-muted">
                          <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-[10px]", over ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}>
                            {over ? <Users className="h-5 w-5" /> : <QrCode className="h-5 w-5" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-semibold">{d.title}</span>
                            <span className="block text-xs text-muted-foreground first-letter:uppercase">
                              {format(new Date(d.event_date), "EEEE d. MMMM", { locale: nb })}{d.audience === "class" && d.class_name ? ` · ${d.class_name}` : " · Hele skolen"}
                            </span>
                          </span>
                          <span className={cn("rounded-[8px] px-2 py-0.5 text-xs font-bold", over ? "bg-muted text-muted-foreground" : "bg-success/15 text-success")}>
                            {over ? "Ferdig" : "Åpen"}
                          </span>
                          <ChevronRight className="h-5 w-5 text-muted-foreground/70" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}

function Intro({ children }: { children?: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-[16px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
      <div className="flex items-end justify-center gap-2 bg-[hsl(var(--sky-soft))] pb-3 pt-5">
        <Icon3D name="teddy" size={64} />
        <Icon3D name="swap" size={44} className="mb-3" />
        <Icon3D name="car" size={60} />
      </div>
      <div className="p-4">
        <h2 className="text-xl font-extrabold">Byttedag på skolen</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
          Lag en byttedag for hele skolen eller én klasse. Elevene skanner en QR-kode, legger ut leker de vil bytte, ser hva de andre har, og tar lekene med på skolen den dagen. Etterpå viser vi hvor mange leker som fikk et nytt hjem.
        </p>
        {children}
      </div>
    </section>
  );
}

function RegisterSchool({ userId, onDone }: { userId: string; onDone: () => void }) {
  const [school, setSchool] = useState<{ name: string; address: string } | null>(null);
  const [name, setName] = useState("");
  const [role, setRole] = useState("Lærer");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!school) return;
    setBusy(true);
    const { error } = await sdb.from("school_accounts").insert({
      user_id: userId, school_name: school.name, school_address: school.address || null, contact_name: name.trim() || null, contact_role: role,
    });
    setBusy(false);
    if (error) return toast({ title: "Kunne ikke registrere", description: error.message, variant: "destructive" });
    toast({ title: `${school.name} er registrert` });
    onDone();
  };

  return (
    <section className="space-y-4 rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
      <h2 className="text-[17px] font-extrabold">Registrer deg som skole</h2>
      {school ? (
        <div className="flex items-center gap-3 rounded-[12px] bg-primary/5 px-3 py-2.5 ring-1 ring-primary/20">
          <School className="h-5 w-5 shrink-0 text-primary" />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{school.name}</span>
            {school.address && <span className="block truncate text-xs text-muted-foreground">{school.address}</span>}
          </span>
          <button type="button" onClick={() => setSchool(null)} className="text-sm font-semibold text-primary">Bytt</button>
        </div>
      ) : (
        <div>
          <p className="mb-2 text-sm text-muted-foreground">Velg skolen din</p>
          <SchoolBrowser saving={null} onPick={(s) => setSchool({ name: s.name, address: s.address })} />
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="contact-name" className="text-sm font-semibold">Navnet ditt</label>
        <Input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="F.eks. Kari Nordmann" className="h-12 rounded-[12px] text-base" />
      </div>
      <div className="space-y-1.5">
        <span className="text-sm font-semibold">Rolle</span>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button key={r} type="button" onClick={() => setRole(r)} aria-pressed={role === r}
              className={cn("h-10 rounded-[10px] px-4 text-sm font-semibold ring-1 transition-colors", role === r ? "bg-foreground text-background ring-foreground" : "bg-background ring-border")}>
              {r}
            </button>
          ))}
        </div>
      </div>
      <Button onClick={save} disabled={!school || busy} className="h-12 w-full rounded-[12px] text-base font-extrabold">
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : "Registrer skolen"}
      </Button>
    </section>
  );
}

function CreateSwapDay({ account, userId, onCreated }: { account: SchoolAccount; userId: string; onCreated: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState<"school" | "class">("class");
  const [className, setClassName] = useState("");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(nextWeekday());
  const [endTime, setEndTime] = useState("15:00");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  const autoTitle = audience === "class" && className.trim() ? `Byttedag i ${className.trim()}` : `Byttedag på ${account.school_name}`;

  const create = async () => {
    if (audience === "class" && !className.trim()) return toast({ title: "Skriv hvilken klasse", variant: "destructive" });
    const endsAt = new Date(`${date}T${endTime || "15:00"}:00`);
    if (endsAt.getTime() <= Date.now()) return toast({ title: "Velg en dag og tid fram i tid", variant: "destructive" });
    setBusy(true);
    let code = "";
    for (let attempt = 0; attempt < 3; attempt++) {
      code = newJoinCode();
      const { error } = await sdb.from("swap_days").insert({
        organizer_id: userId, school_name: account.school_name, title: title.trim() || autoTitle,
        description: description.trim() || null, audience, class_name: audience === "class" ? className.trim() : null,
        event_date: date, ends_at: endsAt.toISOString(), join_code: code,
      });
      if (!error) { setBusy(false); return onCreated(code); }
      if (!/duplicate|unique/i.test(error.message)) { setBusy(false); return toast({ title: "Kunne ikke lage byttedagen", description: error.message, variant: "destructive" }); }
    }
    setBusy(false);
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex h-14 w-full items-center justify-center gap-2 rounded-[14px] bg-primary text-base font-extrabold text-primary-foreground active:scale-[0.98]">
        <Plus className="h-5 w-5" strokeWidth={3} /> Lag ny byttedag
      </button>
    );
  }

  return (
    <section className="space-y-4 rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
      <h2 className="text-[17px] font-extrabold">Ny byttedag</h2>
      <div className="grid grid-cols-2 gap-2">
        {([["class", "En klasse"], ["school", "Hele skolen"]] as const).map(([k, label]) => (
          <button key={k} type="button" onClick={() => setAudience(k)} aria-pressed={audience === k}
            className={cn("h-12 rounded-[12px] text-sm font-bold ring-1 transition-colors", audience === k ? "bg-primary/10 text-primary ring-2 ring-primary" : "bg-background ring-border")}>
            {label}
          </button>
        ))}
      </div>
      {audience === "class" && (
        <div className="space-y-1.5">
          <label htmlFor="class-name" className="text-sm font-semibold">Klasse</label>
          <Input id="class-name" value={className} onChange={(e) => setClassName(e.target.value)} placeholder="F.eks. 4B" className="h-12 rounded-[12px] text-base" />
        </div>
      )}
      <div className="space-y-1.5">
        <label htmlFor="sd-title" className="text-sm font-semibold">Navn på byttedagen</label>
        <Input id="sd-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={autoTitle} className="h-12 rounded-[12px] text-base" />
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <div className="space-y-1.5">
          <label htmlFor="sd-date" className="text-sm font-semibold">Dag</label>
          <Input id="sd-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-12 rounded-[12px] text-base" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="sd-end" className="text-sm font-semibold">Slutter kl.</label>
          <Input id="sd-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="h-12 w-[110px] rounded-[12px] text-base" />
        </div>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Fram til da kan elevene bli med og legge ut leker. Etterpå skjules lekene, og QR-koden viser resultatet.</p>
      <div className="space-y-1.5">
        <label htmlFor="sd-desc" className="text-sm font-semibold">Beskjed til elevene <span className="font-normal text-muted-foreground">(valgfritt)</span></label>
        <Textarea id="sd-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="F.eks. Ta med lekene i en pose med navnet ditt på" className="rounded-[12px] text-base" rows={3} />
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <Button variant="outline" onClick={() => setOpen(false)} className="h-12 rounded-[12px] font-bold">Avbryt</Button>
        <Button onClick={create} disabled={busy} className="h-12 rounded-[12px] text-base font-extrabold">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <><QrCode className="mr-2 h-5 w-5" />Lag byttedag og QR-kode</>}
        </Button>
      </div>
    </section>
  );
}
