import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export const StuckEmailCleaner = () => {
  const [email, setEmail] = useState("");
  const [isClearing, setIsClearing] = useState(false);

  const handleClearEmail = async () => {
    if (!email.trim()) {
      toast.error("Vennligst skriv inn en e-postadresse");
      return;
    }

    setIsClearing(true);
    try {
      const { data, error } = await supabase.functions.invoke('clear-stuck-email', {
        body: { email: email.trim() }
      });

      if (error) throw error;

      toast.success(data.message || "E-postadressen er frigitt");
      setEmail("");
    } catch (error: any) {
      console.error('Error clearing stuck email:', error);
      toast.error(error.message || "Kunne ikke frigjøre e-postadressen");
    } finally {
      setIsClearing(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Frigjør fastlåst e-postadresse</CardTitle>
        <CardDescription>
          Bruk dette verktøyet når en e-postadresse gir "bruker finnes allerede"-feil, men brukeren ikke vises i listen
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="mrs.hala@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isClearing}
          />
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                variant="destructive" 
                disabled={isClearing || !email.trim()}
              >
                {isClearing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Frigjør
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Er du sikker?</AlertDialogTitle>
                <AlertDialogDescription>
                  Dette vil slette alle kontoer (inkludert ubekreftede) knyttet til <strong>{email}</strong>.
                  Denne handlingen kan ikke angres.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Avbryt</AlertDialogCancel>
                <AlertDialogAction onClick={handleClearEmail}>
                  Ja, frigjør e-postadressen
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardContent>
    </Card>
  );
};
