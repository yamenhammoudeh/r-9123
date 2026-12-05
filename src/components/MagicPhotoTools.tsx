import { Loader2, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Icon3D, type Icon3DName } from "@/components/fun/Icon3D";

export type MagicMode = "original" | "remove_bg" | "fun" | "studio";

export const MAGIC_TOOLS: { mode: MagicMode; icon: Icon3DName; label: string; hint: string; tint: string }[] = [
  { mode: "original", icon: "picture", label: "Originalen", hint: "Bildet ditt", tint: "bg-muted" },
  { mode: "remove_bg", icon: "scissors", label: "Fjern bakgrunn", hint: "Bare leken", tint: "bg-[hsl(var(--sky-soft))]" },
  { mode: "fun", icon: "rainbow", label: "Lekebakgrunn", hint: "Farger og moro", tint: "bg-[hsl(var(--sun-soft))]" },
  { mode: "studio", icon: "sparkles", label: "Studio-bilde", hint: "Som i butikken", tint: "bg-[hsl(var(--peach-soft))]" },
];

type Props = {
  results: Partial<Record<MagicMode, string>>;
  selected: MagicMode;
  busy: MagicMode | null;
  onPick: (mode: MagicMode) => void;
  onChangePhoto: () => void;
};

// Checkerboard so a cut-out (transparent) toy reads as "no background".
const CHECKER =
  "repeating-conic-gradient(hsl(var(--muted)) 0% 25%, hsl(var(--card)) 0% 50%) 50% / 24px 24px";

/** Step 1 of the add-toy wizard: the photo with big, kid-friendly AI magic buttons. */
export function MagicPhotoTools({ results, selected, busy, onPick, onChangePhoto }: Props) {
  const shown = results[selected] || results.original;

  return (
    <div className="space-y-4">
      <div
        className="relative overflow-hidden rounded-[28px] aspect-square w-full"
        style={{ background: selected === "remove_bg" ? CHECKER : "hsl(var(--muted))" }}
      >
        {shown && <img src={shown} alt="Leken din" className="h-full w-full object-contain" />}
        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-background/70 backdrop-blur-sm" role="status" aria-live="polite">
            <div className="text-center px-6">
              <div className="mx-auto w-fit animate-bounce"><Icon3D name="wand" size={72} /></div>
              <p className="mt-2 text-lg font-extrabold">Magien jobber …</p>
              <p className="text-sm text-muted-foreground">Fjerner bakgrunnen og lager studiobilde …</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={onChangePhoto}
          disabled={!!busy}
          className="absolute top-3 right-3 flex min-h-11 items-center gap-1.5 rounded-full bg-card/95 px-4 text-sm font-bold shadow-md disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" /> Nytt bilde
        </button>
      </div>

      <div>
        <p className="mb-2 flex items-center gap-2 text-base font-extrabold"><Icon3D name="wand" size={26} /> Gjør bildet magisk</p>
        <div className="grid grid-cols-2 gap-3">
          {MAGIC_TOOLS.map((t) => {
            const done = !!results[t.mode];
            const active = selected === t.mode;
            const loading = busy === t.mode;
            return (
              <button
                key={t.mode}
                type="button"
                aria-pressed={active}
                disabled={!!busy && !loading}
                onClick={() => onPick(t.mode)}
                className={cn(
                  "relative flex min-h-[88px] items-center gap-3 rounded-[22px] border-2 p-3 text-left transition-transform active:scale-[0.97] disabled:opacity-50",
                  t.tint,
                  active ? "border-primary shadow-[0_6px_16px_hsl(var(--primary)/0.25)]" : "border-transparent",
                )}
              >
                <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-card">
                  {loading ? (
                    <Loader2 className="h-7 w-7 animate-spin text-primary" />
                  ) : done && t.mode !== "original" ? (
                    <img src={results[t.mode]} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <Icon3D name={t.icon} size={40} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-extrabold leading-tight">{t.label}</span>
                  <span className="block text-xs text-muted-foreground">
                    {loading ? "Jobber …" : done || t.mode === "original" ? t.hint : "Trykk for å lage"}
                  </span>
                </span>
                {active && (
                  <span className="absolute -top-2 -right-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-sm text-primary-foreground shadow" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
