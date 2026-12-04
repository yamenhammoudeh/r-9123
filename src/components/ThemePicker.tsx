import { useEffect, useState } from "react";
import { Check, Palette } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { THEMES, getTheme, onThemeChange, setTheme, type AppTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** Settings card: choose the app's look. Saved on this device. */
export function ThemePicker() {
  const [current, setCurrent] = useState<AppTheme>(getTheme());
  useEffect(() => onThemeChange(setCurrent), []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5" /> Utseende
        </CardTitle>
        <CardDescription>Velg farger og design for appen</CardDescription>
      </CardHeader>
      <CardContent>
        <div role="radiogroup" aria-label="Design" className="grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const active = current === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setTheme(t.id)}
                className={cn(
                  "relative text-left rounded-2xl border-2 p-3 min-h-[44px] transition-colors",
                  active ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
                )}
              >
                <div className="flex h-14 overflow-hidden rounded-xl mb-2" aria-hidden="true">
                  {t.swatches.map((c) => (
                    <span key={c} className="flex-1" style={{ background: c }} />
                  ))}
                </div>
                <p className="font-bold text-sm">{t.name}</p>
                <p className="text-xs text-muted-foreground leading-snug">{t.description}</p>
                {t.id === "kids" && <p className="mt-1 text-[11px] font-semibold text-primary">Standard</p>}
                {active && (
                  <span className="absolute top-2 right-2 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-4 w-4" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
