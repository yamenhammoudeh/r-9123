import { Check, Sparkles, Wand2, Image as ImageIcon, Camera } from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";

interface ImageVersionSelectorProps {
  originalImage: string;
  backgroundRemovedImage: string | null;
  enhancedImage: string | null;
  selectedVersion: 'original' | 'enhanced';
  onSelectVersion: (version: 'original' | 'enhanced') => void;
  isEnhancing: boolean;
  uploadTime: number | null;
  onChangePhoto?: () => void;
}

const STAGES = [
  { at: 0, text: "Skanner leken…" },
  { at: 4, text: "Fjerner bakgrunnen…" },
  { at: 9, text: "Legger på studiolys…" },
  { at: 14, text: "Siste magiske detaljer…" },
];

const SPARKLES = [
  { l: "12%", t: "18%", d: "0s" }, { l: "80%", t: "12%", d: ".4s" }, { l: "70%", t: "72%", d: ".8s" },
  { l: "20%", t: "78%", d: "1.2s" }, { l: "48%", t: "40%", d: "1.6s" }, { l: "88%", t: "45%", d: "2s" },
];

// One-screen hero: large stage with AI scan effect, and a compact
// Original / Studio toggle underneath.
export const ImageVersionSelector = ({
  originalImage, enhancedImage, selectedVersion, onSelectVersion, isEnhancing, uploadTime, onChangePhoto,
}: ImageVersionSelectorProps) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isEnhancing || !uploadTime) { setElapsed(0); return; }
    const i = setInterval(() => setElapsed((Date.now() - uploadTime) / 1000), 200);
    return () => clearInterval(i);
  }, [isEnhancing, uploadTime]);

  const stage = [...STAGES].reverse().find((s) => elapsed >= s.at) ?? STAGES[0];
  const progress = Math.min(95, (1 - Math.exp(-elapsed / 7)) * 100);
  const shown = selectedVersion === 'enhanced' && enhancedImage ? enhancedImage : originalImage;
  const showingStudio = shown === enhancedImage && !!enhancedImage;

  return (
    <div className="space-y-3">
      {/* Stage */}
      <div className="relative aspect-square w-full max-h-[42vh] max-w-[42vh] mx-auto overflow-hidden rounded-3xl bg-muted shadow-xl shadow-primary/20">
        {showingStudio && <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-accent/20" />}
        <img
          key={shown}
          src={shown}
          alt="Leken din"
          className={cn("relative h-full w-full", showingStudio ? "object-contain animate-ai-reveal" : "object-cover")}
        />

        {isEnhancing && (
          <>
            <div className="absolute inset-0 bg-background/30 backdrop-saturate-50" />
            {/* grid */}
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  "linear-gradient(hsl(var(--primary)/.5) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)/.5) 1px, transparent 1px)",
                backgroundSize: "28px 28px",
              }}
            />
            {/* scan beam */}
            <div className="absolute left-0 right-0 h-24 -translate-y-1/2 animate-ai-scan">
              <div className="h-full w-full bg-gradient-to-b from-transparent via-primary/40 to-transparent" />
              <div className="absolute top-1/2 h-0.5 w-full bg-primary shadow-[0_0_18px_4px_hsl(var(--primary))]" />
            </div>
            {/* corners */}
            {["top-3 left-3 border-t-4 border-l-4", "top-3 right-3 border-t-4 border-r-4", "bottom-3 left-3 border-b-4 border-l-4", "bottom-3 right-3 border-b-4 border-r-4"].map((c) => (
              <span key={c} className={cn("absolute h-8 w-8 rounded-md border-primary-foreground animate-pulse", c)} />
            ))}
            {SPARKLES.map((s, i) => (
              <Sparkles key={i} className="absolute h-5 w-5 text-accent drop-shadow animate-ai-float" style={{ left: s.l, top: s.t, animationDelay: s.d }} />
            ))}
            {/* status pill */}
            <div className="absolute bottom-4 left-4 right-4 rounded-2xl bg-background/85 p-3 backdrop-blur-md shadow-lg">
              <div className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <Wand2 className="h-4 w-4 text-primary animate-ai-spin" />
                <span key={stage.text} className="animate-fade-in">{stage.text}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground">{Math.floor(elapsed)}s</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-300" style={{ width: `${progress}%` }} />
              </div>
            </div>
          </>
        )}

        {showingStudio && !isEnhancing && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-background/70 to-transparent animate-ai-shine" />
          </div>
        )}

        {onChangePhoto && !isEnhancing && (
          <button
            type="button"
            onClick={onChangePhoto}
            className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-background/85 px-3 py-1.5 text-xs font-semibold backdrop-blur shadow"
          >
            <Camera className="h-3.5 w-3.5" /> Bytt bilde
          </button>
        )}
      </div>

      {/* Toggle */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
        {([
          { id: 'original' as const, label: 'Original', icon: ImageIcon, img: originalImage, ready: true },
          { id: 'enhanced' as const, label: 'Studio ✨', icon: Sparkles, img: enhancedImage, ready: !!enhancedImage },
        ]).map((v) => {
          const active = selectedVersion === v.id && v.ready;
          return (
            <button
              key={v.id}
              type="button"
              disabled={!v.ready}
              onClick={() => onSelectVersion(v.id)}
              className={cn(
                "flex items-center gap-2 rounded-xl p-1.5 pr-3 text-left transition-all active:scale-[0.97]",
                active ? "bg-card shadow-md" : "opacity-80",
                !v.ready && "opacity-60",
              )}
            >
              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-background">
                {v.img ? <img src={v.img} alt="" className="h-full w-full object-cover" /> : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/20 to-accent/30">
                    <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold leading-tight">{v.label}</div>
                <div className="text-[11px] text-muted-foreground leading-tight">
                  {v.id === 'enhanced' && !v.ready ? (isEnhancing ? 'Lager…' : 'Ikke tilgjengelig') : active ? 'Valgt' : 'Trykk for å velge'}
                </div>
              </div>
              {active && <Check className="h-4 w-4 text-primary" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
