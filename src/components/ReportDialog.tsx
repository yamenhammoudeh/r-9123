import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface ReportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reportedUserId?: string;
  reportedListingId?: string;
  reportedMessageId?: string;
}

const ReportDialog = ({
  open,
  onOpenChange,
  reportedUserId,
  reportedListingId,
  reportedMessageId,
}: ReportDialogProps) => {
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();

  const reasons = [
    { value: "inappropriate", label: "Upassende innhold" },
    { value: "scam", label: "Svindel eller lureri" },
    { value: "safety", label: "Sikkerhetsbekymring" },
    { value: "spam", label: "Spam eller reklame" },
    { value: "other", label: "Annet" },
  ];

  const handleSubmit = async () => {
    if (!user) return;

    if (!reason) {
      toast({
        title: "Velg en årsak",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await supabase.from('reports').insert({
        reporter_id: user.id,
        reported_user_id: reportedUserId,
        reported_listing_id: reportedListingId,
        reported_message_id: reportedMessageId,
        reason,
        description: description.trim() || null,
      });

      if (error) throw error;

      toast({
        title: "Rapport sendt",
        description: "Takk for at du hjelper til med å holde plattformen trygg",
      });

      onOpenChange(false);
      setReason("");
      setDescription("");
    } catch (error) {
      console.error("Error submitting report:", error);
      toast({
        title: "Feil",
        description: "Kunne ikke sende rapport",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rapporter et problem</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="mb-3 block">Hva er problemet?</Label>
            <RadioGroup value={reason} onValueChange={setReason}>
              {reasons.map((r) => (
                <div key={r.value} className="flex items-center space-x-2">
                  <RadioGroupItem value={r.value} id={r.value} />
                  <Label htmlFor={r.value} className="font-normal cursor-pointer">
                    {r.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div>
            <Label htmlFor="description" className="mb-2 block">
              Beskriv problemet (valgfritt)
            </Label>
            <Textarea
              id="description"
              placeholder="Gi oss mer informasjon..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-24"
            />
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-yellow-800">
              Rapporten blir gjennomgått av moderatorer. Misbruk av rapporteringssystemet kan føre til sanksjoner.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1"
            >
              Avbryt
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isSubmitting || !reason}
              className="flex-1"
            >
              Send rapport
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReportDialog;
