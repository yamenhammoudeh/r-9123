import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Camera, CheckCircle2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { decodeLinkToken, linkParentToChild } from "@/lib/qrUtils";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

const ScanChildQRPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [scanning, setScanning] = useState(false);
  const [linked, setLinked] = useState(false);
  const [childName, setChildName] = useState("");
  const [scanner, setScanner] = useState<Html5Qrcode | null>(null);

  useEffect(() => {
    return () => {
      if (scanner) {
        scanner.stop().catch(console.error);
      }
    };
  }, [scanner]);

  const startScanning = async () => {
    try {
      const html5QrCode = new Html5Qrcode("qr-reader");
      setScanner(html5QrCode);
      setScanning(true);

      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        async (decodedText) => {
          await handleQRCodeScanned(decodedText);
          html5QrCode.stop();
          setScanning(false);
        },
        (error) => {
          // Ignore errors during scanning
        }
      );
    } catch (error) {
      console.error("Error starting scanner:", error);
      toast({
        title: "Feil",
        description: "Kunne ikke starte kameraet. Sjekk tillatelser.",
        variant: "destructive"
      });
      setScanning(false);
    }
  };

  const handleQRCodeScanned = async (token: string) => {
    const decoded = decodeLinkToken(token);
    
    if (!decoded) {
      toast({
        title: "Ugyldig QR-kode",
        description: "QR-koden er utløpt eller ugyldig.",
        variant: "destructive"
      });
      return;
    }

    const { userId: childId } = decoded;

    try {
      // Check if child already has a parent
      const { data: existingLink } = await supabase
        .from('parent_child_links')
        .select('id')
        .eq('child_id', childId)
        .eq('status', 'active')
        .maybeSingle();

      if (existingLink) {
        toast({
          title: "Allerede koblet",
          description: "Dette barnet er allerede koblet til en forelder.",
          variant: "destructive"
        });
        return;
      }

      // Get child's name
      const { data: childProfile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', childId)
        .single();

      if (!childProfile) {
        toast({
          title: "Feil",
          description: "Kunne ikke finne barnets profil.",
          variant: "destructive"
        });
        return;
      }

      // Link parent to child
      await linkParentToChild(user!.id, childId, token);
      
      setChildName(childProfile.full_name);
      setLinked(true);
      
      toast({
        title: "Suksess!",
        description: `Du er nå koblet til ${childProfile.full_name}`,
      });
    } catch (error) {
      console.error("Error linking:", error);
      toast({
        title: "Feil",
        description: "Kunne ikke koble til barnet. Prøv igjen.",
        variant: "destructive"
      });
    }
  };

  if (linked) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <div className="container flex items-center gap-4 py-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/parent-dashboard')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold">Skann QR-kode</h1>
          </div>
        </div>

        <div className="container py-6">
          <Card className="bg-primary/5">
            <CardContent className="py-12 text-center space-y-4">
              <CheckCircle2 className="h-20 w-20 mx-auto text-primary" />
              <div>
                <h2 className="text-2xl font-bold mb-2">Koblet! 🎉</h2>
                <p className="text-lg text-muted-foreground">
                  Du er nå koblet til {childName}
                </p>
              </div>
              <Button onClick={() => navigate('/parent-dashboard')}>
                Gå til oversikt
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
        <div className="container flex items-center gap-4 py-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Skann barnets QR-kode</h1>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        {!scanning ? (
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Koble til barnet ditt</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex justify-center">
                <Camera className="h-24 w-24 text-muted-foreground" />
              </div>
              
              <div className="space-y-3">
                <h3 className="font-semibold text-center">Slik gjør du:</h3>
                <ol className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2">
                    <span className="font-semibold text-primary">1.</span>
                    Be barnet ditt åpne "Koble til forelder" siden
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-primary">2.</span>
                    Trykk på knappen under for å starte skanning
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-primary">3.</span>
                    Rett kameraet mot QR-koden på barnets skjerm
                  </li>
                </ol>
              </div>

              <Button 
                onClick={startScanning} 
                className="w-full"
                size="lg"
              >
                <Camera className="h-5 w-5 mr-2" />
                Start skanning
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-center">Skann QR-koden</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div 
                id="qr-reader" 
                className="rounded-lg overflow-hidden"
                style={{ width: '100%' }}
              />
              <Button 
                variant="outline" 
                onClick={() => {
                  if (scanner) {
                    scanner.stop();
                    setScanning(false);
                  }
                }}
                className="w-full"
              >
                Avbryt
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default ScanChildQRPage;
