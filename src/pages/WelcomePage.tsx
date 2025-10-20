import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mail, MessageSquare, Smartphone } from "lucide-react";

const WelcomePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate("/");
    }
  }, [user, navigate]);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 via-secondary/5 to-accent/10 p-6">
      <div className="w-full max-w-md space-y-8">
        {/* Logo/Header */}
        <div className="text-center space-y-4">
          <div className="text-6xl mb-4">🎮</div>
          <h1 className="text-4xl font-bold text-foreground">
            Velkommen!
          </h1>
          <p className="text-lg text-muted-foreground">
            Bytt, selg og gi bort leker enkelt
          </p>
        </div>

        {/* Auth Options Card */}
        <Card className="shadow-xl border-2">
          <CardContent className="p-6 space-y-4">
            <p className="text-center text-sm text-muted-foreground mb-6">
              Velg hvordan du vil logge inn
            </p>

            {/* Primary Button - Vipps */}
            <Button
              onClick={() => navigate("/auth?method=vipps")}
              className="w-full h-14 text-lg font-semibold bg-[#FF5B24] hover:bg-[#FF5B24]/90 text-white"
            >
              <Smartphone className="mr-3 h-6 w-6" />
              Fortsett med Vipps
            </Button>

            {/* Secondary Buttons Row */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => navigate("/auth?method=sms")}
                variant="outline"
                className="h-14 text-base font-semibold border-2 hover:bg-accent/10"
              >
                <MessageSquare className="mr-2 h-5 w-5" />
                Bruk SMS
              </Button>

              <Button
                onClick={() => navigate("/auth?method=email")}
                variant="outline"
                className="h-14 text-base font-semibold border-2 hover:bg-accent/10"
              >
                <Mail className="mr-2 h-5 w-5" />
                Bruk e-post
              </Button>
            </div>

            {/* Terms */}
            <p className="text-xs text-center text-muted-foreground pt-4">
              Ved å fortsette godtar du våre{" "}
              <button className="underline hover:text-foreground">vilkår</button> og{" "}
              <button className="underline hover:text-foreground">personvernerklæring</button>
            </p>
          </CardContent>
        </Card>

        {/* Footer Info */}
        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">
            Første gang her? Registrering tar bare noen sekunder! ⚡
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomePage;
