import { useEffect, useState } from "react";
import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { onConsentRequest } from "@/lib/locationConsent";

export const LocationConsentDialog = () => {
  const [pending, setPending] = useState<{ resolve: (ok: boolean) => void } | null>(null);
  useEffect(() => { onConsentRequest(setPending); return () => onConsentRequest(null); }, []);
  const answer = (ok: boolean) => { pending?.resolve(ok); setPending(null); };
  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && answer(false)}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader className="items-center text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-2">
            <MapPin className="w-7 h-7 text-primary" />
          </div>
          <DialogTitle>Finn leker i nærheten</DialogTitle>
          <DialogDescription className="text-center">
            For å vise leker nær deg og hvor langt unna de er, trenger vi posisjonen din.
            Telefonen spør deg om lov i neste steg. Vi bruker posisjonen bare mens du bruker appen,
            og deler aldri din nøyaktige posisjon med andre.{" "}
            <Link to="/personvern" className="underline text-primary" onClick={() => answer(false)}>Les mer</Link>
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2 mt-2">
          <Button onClick={() => answer(true)}>Fortsett</Button>
          <Button variant="ghost" onClick={() => answer(false)}>Ikke nå</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
