import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, QrCode, Shield } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { generateLinkToken } from "@/lib/qrUtils";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const LinkParentPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const { data: parentLink } = useQuery({
    queryKey: ['parent-link', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('parent_child_links')
        .select('*, profiles!parent_child_links_parent_id_fkey(full_name)')
        .eq('child_id', user!.id)
        .eq('status', 'active')
        .maybeSingle();
      return data;
    },
    enabled: !!user
  });

  const qrToken = user ? generateLinkToken(user.id) : '';

  if (parentLink) {
    return (
      <div className="min-h-screen bg-background pb-20">
        <div className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
          <div className="container flex items-center gap-4 py-3">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="font-semibold">Foreldre-kobling</h1>
          </div>
        </div>

        <div className="container py-6 space-y-6">
          <Card className="bg-primary/5">
            <CardContent className="py-8 text-center space-y-4">
              <Shield className="h-16 w-16 mx-auto text-primary" />
              <div>
                <h2 className="text-2xl font-bold mb-2">Du er koblet til en forelder! ✓</h2>
                <p className="text-muted-foreground">
                  Koblet til: {parentLink.profiles?.full_name}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="py-6">
              <p className="text-sm text-muted-foreground">
                Dine annonser og byttetilbud må godkjennes av forelderen din før de publiseres.
              </p>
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
          <h1 className="font-semibold">Koble til forelder</h1>
        </div>
      </div>

      <div className="container py-6 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-center">Vis denne QR-koden til forelderen din</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-center p-6 bg-white rounded-lg">
              <QRCodeSVG 
                value={qrToken} 
                size={256}
                level="H"
                includeMargin={true}
              />
            </div>
            
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <QrCode className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <h3 className="font-semibold mb-1">Hvordan fungerer det?</h3>
                  <p className="text-sm text-muted-foreground">
                    Forelderen din skanner denne koden med sin telefon for å koble kontoen din til deres konto.
                  </p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-primary mt-0.5" />
                <div>
                  <h3 className="font-semibold mb-1">Trygt og sikkert</h3>
                  <p className="text-sm text-muted-foreground">
                    Etter koblingen må forelderen din godkjenne alle dine annonser og bytter for å holde deg trygg.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <p className="text-sm text-center text-muted-foreground">
                QR-koden utløper om 24 timer
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default LinkParentPage;
