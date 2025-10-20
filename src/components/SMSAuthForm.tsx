import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, MessageSquare, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

type SMSAuthStep = "phone" | "otp" | "details";

export const SMSAuthForm = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<SMSAuthStep>("phone");
  const [isLoading, setIsLoading] = useState(false);
  
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const sendOTP = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke('send-sms-verification', {
        body: { phone_number: phone }
      });

      if (error) throw error;

      toast({
        title: "SMS sendt! 📱",
        description: "Sjekk telefonen din for verifiseringskoden"
      });
      setStep("otp");
    } catch (error: any) {
      toast({
        title: "Kunne ikke sende SMS",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOTP = async () => {
    setIsLoading(true);
    try {
      // Verify the OTP code
      const { data, error } = await supabase.functions.invoke('verify-phone-code', {
        body: { phone_number: phone, code: otp }
      });

      if (error) throw error;

      if (data.verified) {
        // Check if user exists
        if (data.user_exists) {
          // Log in existing user
          toast({
            title: "Velkommen tilbake! 🎉",
            description: "Du er nå logget inn"
          });
          navigate("/");
        } else {
          // New user - collect additional details
          setStep("details");
        }
      }
    } catch (error: any) {
      toast({
        title: "Ugyldig kode",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const completeSignup = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        phone,
        password,
        options: {
          data: {
            full_name: name,
            email: email || undefined
          }
        }
      });

      if (error) throw error;

      toast({
        title: "Konto opprettet! 🎉",
        description: "Velkommen til Lekebytte!"
      });
      navigate("/");
    } catch (error: any) {
      toast({
        title: "Feil ved registrering",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Phone Input Step
  if (step === "phone") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate("/welcome")}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="text-5xl mb-4">📱</div>
            <CardTitle className="text-2xl">Skriv inn telefonnummer</CardTitle>
            <CardDescription>
              Vi sender deg en verifiseringskode på SMS
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Telefonnummer</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+47 123 45 678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-12 text-lg"
              />
            </div>
            <Button
              onClick={sendOTP}
              disabled={!phone || isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sender...
                </>
              ) : (
                <>
                  <MessageSquare className="mr-2 h-5 w-5" />
                  Send kode
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // OTP Verification Step
  if (step === "otp") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep("phone")}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="text-5xl mb-4">🔐</div>
            <CardTitle className="text-2xl">Verifiser koden</CardTitle>
            <CardDescription>
              Vi sendte en 6-sifret kode til {phone}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex justify-center">
              <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
            <Button
              onClick={verifyOTP}
              disabled={otp.length !== 6 || isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Verifiserer...
                </>
              ) : (
                "Verifiser"
              )}
            </Button>
            <Button
              variant="ghost"
              onClick={sendOTP}
              disabled={isLoading}
              className="w-full"
            >
              Send koden på nytt
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Additional Details Step (for new users)
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="text-center">
          <div className="text-5xl mb-4">👤</div>
          <CardTitle className="text-2xl">Fortell oss litt om deg</CardTitle>
          <CardDescription>
            Fullfør registreringen din
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Navn</Label>
            <Input
              id="name"
              type="text"
              placeholder="Ditt fulle navn"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-post (valgfritt)</Label>
            <Input
              id="email"
              type="email"
              placeholder="din@epost.no"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Opprett passord</Label>
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <Button
            onClick={completeSignup}
            disabled={!name || !password || isLoading}
            className="w-full h-12 text-base"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Oppretter konto...
              </>
            ) : (
              "Fullfør registrering 🎉"
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
