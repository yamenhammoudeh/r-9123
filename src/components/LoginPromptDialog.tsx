import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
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
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader className="items-center text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            <Sparkles className="w-7 h-7 text-primary" />
          </div>
          <DialogTitle>{reason?.title}</DialogTitle>
          <DialogDescription className="text-center">
            {reason?.description} Det tar under ett minutt, og er helt gratis.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 mt-2">
          <Button onClick={() => go("signup")}>Opprett gratis konto</Button>
          <Button variant="outline" onClick={() => go("login")}>Jeg har allerede konto</Button>
          <Button variant="ghost" onClick={() => setReason(null)}>Ikke nå</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
