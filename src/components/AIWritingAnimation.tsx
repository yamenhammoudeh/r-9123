import { useEffect, useState } from "react";
import { Sparkles, Wand2, PenLine, Eye, Tag } from "lucide-react";

const STEPS = [
  { icon: Eye, text: "Roboten ser på leken…" },
  { icon: Tag, text: "Finner merke og alder…" },
  { icon: PenLine, text: "Skriver en kul tittel…" },
  { icon: Wand2, text: "Drysser på litt magi…" },
];
const WORDS = ["Superkul", "leke", "i", "fin", "stand", "–", "perfekt", "for", "lek!", "✨"];

export const AIWritingAnimation = ({ image }: { image?: string | null }) => {
  const [step, setStep] = useState(0);
  const [words, setWords] = useState(0);
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const a = setInterval(() => setStep(s => (s + 1) % STEPS.length), 1800);
    const b = setInterval(() => setWords(w => (w + 1) % (WORDS.length + 3)), 350);
    const c = setInterval(() => setSecs(s => s + 1), 1000);
    return () => { clearInterval(a); clearInterval(b); clearInterval(c); };
  }, []);
  const S = STEPS[step];
  const progress = Math.min(95, secs * 9);
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/15 via-accent/10 to-primary/5 p-5 animate-fade-in">
      {/* floating sparkles */}
      {[...Array(8)].map((_, i) => (
        <Sparkles key={i} className="absolute text-primary/50 animate-ai-float"
          style={{ left: `${(i * 37) % 95}%`, top: `${(i * 53) % 90}%`, width: 10 + (i % 3) * 6, animationDelay: `${i * 0.4}s` }} />
      ))}
      <div className="relative flex flex-col items-center">
        {/* Robot */}
        <div className="relative w-36 h-36 animate-bounce [animation-duration:2.2s]">
          <div className="absolute left-1/2 -top-1 -translate-x-1/2 w-1 h-5 bg-primary rounded-full" />
          <div className="absolute left-1/2 -top-3 -translate-x-1/2 w-4 h-4 rounded-full bg-accent animate-ping" />
          <div className="absolute left-1/2 -top-3 -translate-x-1/2 w-4 h-4 rounded-full bg-accent" />
          <div className="absolute inset-x-2 top-4 bottom-2 rounded-[2rem] bg-gradient-to-br from-primary to-accent shadow-xl flex items-center justify-center">
            <div className="w-[82%] h-[70%] rounded-2xl bg-background/95 flex flex-col items-center justify-center gap-2 overflow-hidden relative">
              {image ? <img src={image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" /> : null}
              <div className="relative flex gap-4">
                <span className="w-4 h-5 rounded-full bg-foreground animate-[pulse_1.5s_ease-in-out_infinite]" />
                <span className="w-4 h-5 rounded-full bg-foreground animate-[pulse_1.5s_ease-in-out_infinite]" />
              </div>
              <span className="relative w-8 h-3 rounded-b-full bg-primary" />
              <div className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-primary/30 to-transparent animate-ai-scan" />
            </div>
          </div>
          <PenLine className="absolute -right-3 bottom-2 w-9 h-9 text-primary drop-shadow animate-[wiggle_0.6s_ease-in-out_infinite]" style={{ animation: "ai-float 0.8s ease-in-out infinite" }} />
        </div>

        {/* status */}
        <div key={step} className="mt-4 flex items-center gap-2 rounded-full bg-background/90 px-4 py-2 shadow-md animate-fade-in">
          <S.icon className="w-5 h-5 text-primary" />
          <span className="text-base font-bold text-foreground">{S.text}</span>
        </div>

        {/* typing paper */}
        <div className="mt-4 w-full rounded-2xl bg-background/90 p-4 shadow-inner min-h-[64px]">
          <p className="text-sm text-foreground/80 leading-relaxed">
            {WORDS.slice(0, Math.min(words, WORDS.length)).join(" ")}
            <span className="inline-block w-0.5 h-4 ml-0.5 align-middle bg-primary animate-pulse" />
          </p>
        </div>

        <div className="mt-4 w-full h-2.5 rounded-full bg-background/70 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-1000" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Bare noen sekunder til… {secs}s</p>
      </div>
    </div>
  );
};
