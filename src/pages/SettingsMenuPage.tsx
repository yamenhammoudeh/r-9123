import { useEffect, useState, type ComponentType } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  School,
  ArrowLeft, ChevronRight, UserRound, MapPin, Phone, KeyRound, Bell, Volume2, Package, Heart, Bookmark,
  Coins, Users, ShieldCheck, LifeBuoy, HelpCircle, FileText, Lock, LogOut, Trash2, Baby, QrCode,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { isReadAloudOn, setReadAloud, onReadAloudChange, say } from "@/lib/speech";
import { cn } from "@/lib/utils";

type Row = {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value?: string;
  to?: string;
  onClick?: () => void;
  toggle?: { on: boolean; set: (v: boolean) => void };
  tone?: "danger";
};

/** Settings in the usual phone style: grouped rows with an icon, a name and an arrow. */
export default function SettingsMenuPage() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [readAloud, setReadAloudState] = useState(isReadAloudOn());
  useEffect(() => onReadAloudChange(() => setReadAloudState(isReadAloudOn())), []);

  const { data: profile } = useQuery({
    queryKey: ["settings-profile", user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data } = await supabase.from("profiles").select("full_name, avatar_url, location, coins, school_name").eq("id", user!.id).maybeSingle();
      return data;
    },
  });

  const groups: { title: string; rows: Row[] }[] = [
    {
      title: "Konto",
      rows: [
        { icon: UserRound, label: "Profil og bilde", to: "/settings#profil" },
        { icon: School, label: "Skole", value: profile?.school_name || "Velg skole", to: "/innstillinger/skole" },
        { icon: QrCode, label: "Bli med på byttedag", to: "/byttedag" },
        { icon: Users, label: "For skoler og lærere", to: "/skole" },
        { icon: MapPin, label: "Adresser og møtesteder", value: profile?.location || undefined, to: "/settings#info" },
        { icon: Phone, label: "Telefon og e-post", to: "/settings#kontakt" },
        { icon: KeyRound, label: "Passord", to: "/settings#passord" },
      ],
    },
    {
      title: "Mine ting",
      rows: [
        { icon: Package, label: "Mine leker", to: "/my-listings" },
        { icon: Heart, label: "Likte leker", to: "/likte" },
        { icon: Bookmark, label: "Mine søk", to: "/profile?tab=searches" },
        { icon: Coins, label: "Mynter", value: profile?.coins != null ? `${profile.coins}` : undefined, to: "/buy-coins" },
        { icon: Users, label: "Venner og invitasjoner", to: "/settings#venner" },
      ],
    },
    {
      title: "Varsler og lyd",
      rows: [
        { icon: Bell, label: "Varsler", to: "/settings#varsler" },
        {
          icon: Volume2,
          label: "Bamse leser høyt",
          toggle: {
            on: readAloud,
            set: (v) => {
              setReadAloud(v);
              if (v) say("Nå leser jeg høyt for deg.", { force: true });
            },
          },
        },
      ],
    },
    {
      title: "Foreldre og trygghet",
      rows: [
        { icon: Baby, label: "Koble til en forelder", to: "/link-parent" },
        { icon: ShieldCheck, label: "Foreldreoversikt", to: "/parent-dashboard" },
        { icon: QrCode, label: "Skann barnets QR-kode", to: "/scan-child-qr" },
      ],
    },
    {
      title: "Hjelp",
      rows: [
        { icon: HelpCircle, label: "Slik bytter du", to: "/hjelp" },
        { icon: LifeBuoy, label: "Kontakt oss", to: "/support" },
      ],
    },
    {
      title: "Om",
      rows: [
        { icon: Lock, label: "Personvern", to: "/personvern" },
        { icon: FileText, label: "Brukervilkår", to: "/vilkar" },
      ],
    },
  ];

  const first = profile?.full_name?.split(" ")[0];

  return (
    <div className="min-h-screen bg-muted/40 pb-10">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur">
        <button type="button" aria-label="Tilbake" onClick={() => navigate(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-extrabold">Innstillinger</h1>
      </header>

      <div className="mx-auto max-w-xl px-4">
        {/* Who is signed in */}
        {user ? (
          <button
            type="button"
            onClick={() => navigate("/settings#profil")}
            className="mt-4 flex w-full items-center gap-3 rounded-[12px] bg-card p-4 text-left shadow-[0_1px_2px_rgba(16,24,48,0.06)] active:bg-muted"
          >
            <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-[hsl(var(--sky-soft))] text-lg font-extrabold">
              {profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : first?.[0] || <UserRound className="h-6 w-6" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-extrabold">{profile?.full_name || "Din profil"}</span>
              <span className="block truncate text-sm text-muted-foreground">{user.email || user.phone || "Se og endre profilen"}</span>
            </span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>
        ) : (
          <button type="button" onClick={() => navigate("/auth")} className="mt-4 h-12 w-full rounded-[10px] bg-primary font-extrabold text-primary-foreground">
            Logg inn
          </button>
        )}

        {groups.map((g) => (
          <section key={g.title} className="mt-6" aria-label={g.title}>
            <h2 className="mb-1.5 px-4 text-[13px] font-semibold text-muted-foreground">{g.title}</h2>
            <ul className="divide-y divide-border/70 overflow-hidden rounded-[12px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
              {g.rows.map((r) => {
                const content = (
                  <>
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-muted text-foreground/80">
                      <r.icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{r.label}</span>
                    {r.value && <span className="max-w-[40%] truncate text-sm text-muted-foreground tabular-nums">{r.value}</span>}
                    {r.toggle ? (
                      <Switch checked={r.toggle.on} onCheckedChange={r.toggle.set} aria-label={r.label} />
                    ) : (
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground/70" />
                    )}
                  </>
                );
                return (
                  <li key={r.label}>
                    {r.toggle ? (
                      <div className="flex min-h-[52px] items-center gap-3 px-4 py-2">{content}</div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => (r.onClick ? r.onClick() : r.to && navigate(r.to))}
                        className="flex min-h-[52px] w-full items-center gap-3 px-4 py-2 text-left transition-colors active:bg-muted"
                      >
                        {content}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}

        {user && (
          <section className="mt-6" aria-label="Konto">
            <ul className="divide-y divide-border/70 overflow-hidden rounded-[12px] bg-card shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
              <li>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    navigate("/");
                  }}
                  className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold active:bg-muted"
                >
                  <LogOut className="h-[18px] w-[18px]" /> Logg ut
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate("/settings#slett")}
                  className={cn("flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold text-destructive active:bg-muted")}
                >
                  <Trash2 className="h-[18px] w-[18px]" /> Slett konto
                </button>
              </li>
            </ul>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">Lekebytte · versjon 1.0</p>
      </div>
    </div>
  );
}
