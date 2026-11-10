import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles, UserPlus, LogIn, ChevronRight, Gift, Repeat, Heart } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import toysVideo from "@/assets/videos/toys_floating_loop.mp4.asset.json";
import { onLoginPrompt, LoginPromptReason } from "@/lib/loginPrompt";

export const LoginPromptDialog = () => {
  const [reason, setReason] = useState<LoginPromptReason | null>(null);
  const navigate = useNavigate();
  useEffect(() => { onLoginPrompt(setReason); return () => onLoginPrompt(null); }, []);
  const go = (mode: "login" | "signup") => {
    setReason(null);
    navigate(`/auth?mode=${mode}`);
  };
  return (
    <Dialog open={!!reason} onOpenChange={(o) => !o && setReason(null)}>
      <DialogContent className="w-[94vw] max-w-md rounded-[2rem] p-6 sm:p-8 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-72 h-72 rounded-full bg-primary/20 blur-3xl" />
        <DialogHeader className="relative items-center text-center">
          <div className="relative w-24 h-24 mb-3 flex items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-primary/15 animate-ping [animation-duration:2.4s]" />
            <span className="absolute inset-2 rounded-full bg-gradient-to-br from-primary to-accent shadow-lg" />
            <Sparkles className="relative w-11 h-11 text-primary-foreground animate-pulse" />
            <span className="absolute -top-1 -left-2 w-9 h-9 rounded-full bg-background shadow-md flex items-center justify-center animate-bounce [animation-duration:2s]"><Gift className="w-4 h-4 text-primary" /></span>
            <span className="absolute -bottom-1 -right-2 w-9 h-9 rounded-full bg-background shadow-md flex items-center justify-center animate-bounce [animation-duration:2.6s]"><Repeat className="w-4 h-4 text-primary" /></span>
            <span className="absolute top-1 -right-4 w-7 h-7 rounded-full bg-background shadow-md flex items-center justify-center animate-bounce [animation-duration:3s]"><Heart className="w-3.5 h-3.5 text-destructive" /></span>
          </div>
          <DialogTitle className="text-2xl">{reason?.title}</DialogTitle>
          <DialogDescription className="text-center text-base">
            {reason?.description} Det tar under ett minutt, og er helt gratis.
          </DialogDescription>
        </DialogHeader>
        <div className="relative grid gap-3 mt-4">
          <button
            onClick={() => go("signup")}
            className="group relative overflow-hidden flex items-center gap-4 w-full rounded-2xl px-5 py-5 text-left bg-gradient-to-r from-primary to-accent text-primary-foreground shadow-xl ring-2 ring-primary/30 transition-transform active:scale-[0.97] hover:-translate-y-0.5"
          >
            <video src={toysVideo.url} autoPlay loop muted playsInline aria-hidden className="absolute inset-0 w-full h-full object-cover scale-110" />
            <span className="absolute inset-0 bg-gradient-to-r from-primary/80 via-primary/40 to-accent/70" />
            <span className="absolute inset-y-0 -left-1/2 w-1/3 bg-primary-foreground/25 skew-x-[-20deg] animate-[ai-shine_2.8s_ease-in-out_infinite]" />
            <span className="relative w-12 h-12 rounded-xl bg-primary-foreground/20 flex items-center justify-center"><UserPlus className="w-6 h-6" /></span>
            <span className="relative flex-1">
              <span className="block text-lg font-bold leading-tight drop-shadow">Opprett gratis konto</span>
              <span className="block text-sm opacity-90">Start å bytte leker i dag</span>
            </span>
            <ChevronRight className="relative w-6 h-6 transition-transform group-hover:translate-x-1" />
          </button>
          <button
            onClick={() => go("login")}
            className="group relative overflow-hidden flex items-center gap-4 w-full rounded-2xl px-5 py-4 text-left border-2 border-border bg-card hover:border-primary transition-all active:scale-[0.97]"
          >
            <span className="relative w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center"><LogIn className="w-6 h-6 text-primary" /></span>
            <span className="flex-1">
              <span className="block text-lg font-bold leading-tight text-foreground">Jeg har allerede konto</span>
              <span className="block text-sm text-muted-foreground">Logg inn med SMS, e-post eller Google</span>
            </span>
            <ChevronRight className="w-6 h-6 text-muted-foreground transition-transform group-hover:translate-x-1" />
          </button>
          <button onClick={() => setReason(null)} className="py-3 text-base font-medium text-muted-foreground hover:text-foreground">
            Ikke nå
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
