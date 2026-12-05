import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { isReadAloudOn, onReadAloudChange, say, setReadAloud, speechSupported } from "@/lib/speech";
import { cn } from "@/lib/utils";

/** Speaker toggle: Bamse reads instructions aloud. Tapping it also repeats `text`. */
export function ReadAloudButton({ text, className }: { text?: string; className?: string }) {
  const [on, setOn] = useState(isReadAloudOn());
  useEffect(() => onReadAloudChange(() => setOn(isReadAloudOn())), []);
  if (!speechSupported()) return null;

  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Bamse leser høyt (på). Trykk for å slå av" : "Bamse leser høyt (av). Trykk for å slå på"}
      onClick={() => {
        // Simple on/off. When switched on, Bamse says the current instruction.
        setReadAloud(!on);
        if (!on) say(text || "Nå leser Bamse høyt for deg!", { force: true });
      }}
      className={cn("grid h-11 w-11 place-items-center rounded-full", className)}
    >
      {on ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6 opacity-60" />}
    </button>
  );
}
