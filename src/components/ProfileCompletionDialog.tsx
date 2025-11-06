import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";
import { DateScrollPicker } from "@/components/ui/date-scroll-picker";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";
import { format } from "date-fns";

interface ProfileCompletionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onComplete: () => void;
}

export const ProfileCompletionDialog = ({ open, onOpenChange, userId, onComplete }: ProfileCompletionDialogProps) => {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState<Date>();
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);

  const handleSubmit = async () => {
    setIsLoading(true);
    
    try {
      const updates: any = {};
      
      if (email) updates.email = email;
      if (dateOfBirth) updates.date_of_birth = format(dateOfBirth, 'yyyy-MM-dd');
      if (address) {
        updates.location = address;
        if (latitude) updates.latitude = latitude;
        if (longitude) updates.longitude = longitude;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: "Profil oppdatert! ✅",
        description: "Informasjonen din er lagret"
      });

      onComplete();
      onOpenChange(false);
    } catch (error: any) {
      toast({
        title: "Feil",
        description: error.message || "Kunne ikke oppdatere profil",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkip = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Fullfør profilen din</DialogTitle>
          <DialogDescription>
            Legg til mer informasjon for å få en bedre opplevelse (valgfritt)
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="email">E-post</Label>
            <Input
              id="email"
              type="email"
              placeholder="din@epost.no"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Fødselsdato</Label>
            <DateScrollPicker
              value={dateOfBirth}
              onSelect={setDateOfBirth}
            />
          </div>

          <div className="space-y-2">
            <Label>Adresse</Label>
            <GooglePlacesAutocomplete
              value={address}
              onChange={(value, location) => {
                setAddress(value);
                if (location) {
                  setLatitude(location.latitude);
                  setLongitude(location.longitude);
                }
              }}
              placeholder="Søk etter adresse..."
            />
          </div>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={handleSkip}
            disabled={isLoading}
            className="flex-1"
          >
            Hopp over
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex-1"
          >
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Lagre
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
