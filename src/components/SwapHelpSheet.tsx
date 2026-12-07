import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon3D, type Icon3DName } from "@/components/fun/Icon3D";
import { cn } from "@/lib/utils";
import { say } from "@/lib/speech";
import { useEffect } from "react";

const STEPS: { icon: Icon3DName; title: string; text: string }[] = [
  { icon: "gift", title: "1. Sendt", text: "Noen har foreslått et bytte. Du ser hvilken leke du gir og hvilken du får." },
  { icon: "thumbsup", title: "2. Svar", text: "Den som fikk forslaget trykker «Godta byttet» eller «Nei takk». Har du fått et forslag, er det din tur." },
  { icon: "handshake", title: "3. Møte", text: "Når byttet er godtatt, trykker dere «Avtal møte» og velger sted, dag og klokkeslett. Ta med en voksen." },
  { icon: "party", title: "4. Byttet", text: "Dere møtes og bytter leker. Etterpå kan dere gi hverandre en stjerne." },
];

/** "How does this work?" – explains the four swap steps in plain words, with the current one highlighted. */
export function SwapHelpSheet({ open, onOpenChange, step, nextText }: { open: boolean; onOpenChange: (o: boolean) => void; step: number; nextText: string }) {
  useEffect(() => {
    if (open) say(`Slik funker et bytte. Nå: ${nextText}`);
  }, [open, nextText]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] w-[96vw] max-w-md flex-col gap-0 overflow-hidden rounded-[14px] p-0" onClick={(e) => e.stopPropagation()}>
        <DialogHeader className="px-5 pb-2 pt-5 text-left">
          <DialogTitle className="text-xl font-extrabold">Slik funker et bytte</DialogTitle>
          <DialogDescription>Fire enkle steg. Det grønne steget er der dere er nå.</DialogDescription>
        </DialogHeader>
        <div className="mx-4 mb-3 rounded-[10px] bg-[hsl(var(--sun-soft))] px-4 py-3">
          <p className="text-xs font-semibold text-foreground/60">Det du skal gjøre nå</p>
          <p className="text-[15px] font-extrabold">{nextText}</p>
        </div>
        <ol className="flex-1 space-y-2 overflow-y-auto px-4 pb-3">
          {STEPS.map((s, i) => {
            const n = i + 1;
            const now = n === step;
            const done = n < step;
            return (
              <li key={s.title} className={cn("flex gap-3 rounded-[10px] border-2 p-3", now ? "border-[#2BB673] bg-[#2BB673]/10" : "border-border bg-card", done && "opacity-60")}>
                <Icon3D name={s.icon} size={36} />
                <div className="min-w-0">
                  <p className="font-extrabold">{s.title}{now && <span className="ml-2 rounded-[6px] bg-[#2BB673] px-1.5 py-0.5 text-[11px] font-bold text-white">Nå</span>}{done && " ✓"}</p>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="border-t px-4 py-3">
          <Button onClick={() => onOpenChange(false)} className="h-12 w-full rounded-[10px] text-base font-extrabold">Skjønner!</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
