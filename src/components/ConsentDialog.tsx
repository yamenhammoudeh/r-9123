import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface ConsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConsent: () => void;
  scope: string;
  purpose: string;
}

const ConsentDialog = ({ open, onOpenChange, onConsent, scope, purpose }: ConsentDialogProps) => {
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleConsent = async () => {
    if (!agreed) {
      toast({
        title: "Samtykke påkrevd",
        description: "Du må godta vilkårene for å fortsette.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Record consent
      const { error } = await supabase.from('consents').insert({
        user_id: user.id,
        scope,
        purpose,
        version: '1.0',
        legal_basis: 'consent',
        ip_address: null, // Client can't reliably get IP
        user_agent: navigator.userAgent,
      });

      if (error) throw error;

      toast({
        title: "Samtykke registrert",
        description: "Du kan nå fortsette med import.",
      });

      onConsent();
      onOpenChange(false);
    } catch (error) {
      console.error('Error recording consent:', error);
      toast({
        title: "Feil",
        description: "Kunne ikke registrere samtykke. Prøv igjen.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Personvernsamtykke</DialogTitle>
          <DialogDescription className="space-y-3 pt-4">
            <div>
              For å importere kontakter fra Google trenger vi ditt samtykke til å behandle følgende data:
            </div>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Kontaktenes navn</li>
              <li>E-postadresser</li>
              <li>Telefonnumre</li>
            </ul>
            <div className="text-sm">
              <strong>Hvordan vi bruker dataene:</strong>
            </div>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Vi hasher (krypterer) alle e-poster og telefonnumre</li>
              <li>Vi matcher hashede verdier mot eksisterende brukere</li>
              <li>Vi lagrer ALDRI ren tekst av kontaktinformasjon</li>
              <li>Du kan slette alle importerte data når som helst</li>
            </ul>
            <div className="text-sm font-semibold">
              {purpose}
            </div>
            <div className="text-sm text-muted-foreground">
              I henhold til GDPR har du rett til å trekke tilbake samtykke når som helst,
              få innsyn i dine data og be om sletting.
            </div>
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center space-x-2 py-4">
          <Checkbox
            id="consent"
            checked={agreed}
            onCheckedChange={(checked) => setAgreed(checked as boolean)}
          />
          <Label
            htmlFor="consent"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
          >
            Jeg godtar behandling av mine kontaktdata i henhold til vilkårene over
          </Label>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Avbryt
          </Button>
          <Button onClick={handleConsent} disabled={!agreed || loading}>
            {loading ? "Behandler..." : "Godta og fortsett"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ConsentDialog;
