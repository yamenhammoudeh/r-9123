import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, MessageSquare, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type SMSAuthStep = "phone" | "otp" | "password" | "details" | "link-account";

const COUNTRIES = [
  { code: '+47', name: 'Norge', flag: '🇳🇴' },
  { code: '+46', name: 'Sverige', flag: '🇸🇪' },
  { code: '+45', name: 'Danmark', flag: '🇩🇰' },
  { code: '+1', name: 'USA', flag: '🇺🇸' },
  { code: '+44', name: 'UK', flag: '🇬🇧' },
];

export const SMSAuthForm = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<SMSAuthStep>("phone");
  const [isLoading, setIsLoading] = useState(false);
  
  const [countryCode, setCountryCode] = useState("+47");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [linkEmail, setLinkEmail] = useState("");
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);

  // Parse and simplify error messages from backend functions (Twilio, config, rate limits)
  const formatFunctionsError = (error: any) => {
    try {
      const bodyCandidate = error?.context?.response?.body ?? error?.context?.body ?? error?.details ?? error?.message;
      let p: any = bodyCandidate;
      if (typeof bodyCandidate === 'string') {
        try { p = JSON.parse(bodyCandidate); } catch { /* ignore */ }
      }
      p = p || {};
      let description = '';

      if (p?.code === 20003 || p?.status === 401 || /authenticate/i.test(p?.message || '')) {
        description = 'Twilio-autentisering feilet. Kontroller Account SID og Auth Token i SMS-innstillinger.';
      } else if (p?.code === 21211 || /not a valid.*phone number/i.test(p?.message || '')) {
        description = 'Mottaker-nummeret er ugyldig. Bruk internasjonalt format, f.eks. +47XXXXXXXX.';
      } else if (p?.code === 21606 || /From phone number.*valid.*SMS/i.test(p?.message || '')) {
        description = 'Fra-nummeret er ikke SMS-aktivert eller ikke kjøpt/verifisert i Twilio.';
      } else if (p?.code === 21610 || /unsubscribed/i.test(p?.message || '')) {
        description = 'Mottaker har stoppet SMS fra dette nummeret. Be mottakeren sende START til ditt Twilio-nummer.';
      } else if (p?.code === 21660 || /Mismatch between the 'From' number/i.test(p?.message || '')) {
        description = 'Avsender-nummeret passer ikke med kontoen. Bruk Twilio-nummeret som er satt i SMS-innstillinger.';
      } else if (p?.code === 21266 || /'To' and 'From' number cannot be the same/i.test(p?.message || '')) {
        description = 'Avsender-nummer og mottaker-nummer kan ikke være like. Oppdater Twilio-nummer i SMS-innstillinger og bruk ditt eget nummer som mottaker.';
      } else if (error?.status === 429 || p?.status === 429 || p?.remainingSeconds) {
        const secs = Number(p?.remainingSeconds ?? 60);
        description = `For mange forsøk. Vent ${Math.ceil(secs / 60)} min (${secs}s) før du prøver igjen.`;
      } else if (/credentials|not configured|mangler/i.test(error?.message || '') || /konfigurert/i.test(p?.error || '')) {
        description = 'SMS-tjenesten er ikke riktig konfigurert. Kontroller innstillingene i adminpanelet.';
      } else {
        description = p?.error || p?.message || error?.message || 'Ukjent feil ved sending av SMS.';
      }

      if (p?.more_info && typeof p.more_info === 'string') {
        description += ` — Mer info: ${p.more_info}`;
      }
      if (p?.code || p?.status) {
        const code = p?.code ? `Twilio-kode: ${p.code}` : undefined;
        const status = p?.status ? `status: ${p.status}` : undefined;
        const suffix = [code, status].filter(Boolean).join(', ');
        if (suffix) description += ` (${suffix})`;
      }

      return typeof description === 'string' ? description : JSON.stringify(description);
    } catch {
      return error?.message || 'Kunne ikke sende SMS';
    }
  };

  // Cooldown countdown for resending
  useEffect(() => {
    if (resendCooldownSeconds > 0) {
      const t = setTimeout(() => setResendCooldownSeconds((s) => s - 1), 1000);
      return () => clearTimeout(t);
    }
  }, [resendCooldownSeconds]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const sendOTP = async () => {
    const fullPhone = countryCode + phoneNumber;
    setIsLoading(true);
    try {
      const { error } = await supabase.functions.invoke('send-sms-verification', {
        body: { phone_number: fullPhone }
      });

      if (error) throw error;

      toast({
        title: "SMS sendt! 📱",
        description: "Sjekk telefonen din for verifiseringskoden"
      });
      setResendCooldownSeconds(300);
      setStep("otp");
    } catch (error: any) {
      // Try to extract remainingSeconds to start a visible cooldown timer
      try {
        const body = error?.context?.response?.body ?? error?.context?.body ?? error?.details ?? error?.message;
        let p: any = body;
        if (typeof body === 'string') { try { p = JSON.parse(body); } catch {} }
        if (p?.remainingSeconds) setResendCooldownSeconds(Number(p.remainingSeconds));
      } catch {}
      const description = formatFunctionsError(error);
      toast({
        title: "Kunne ikke sende SMS",
        description,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const verifyOTP = async () => {
    const fullPhone = countryCode + phoneNumber;
    if (!otp || otp.length !== 6) {
      toast({
        title: "Feil",
        description: "Vennligst skriv inn den 6-sifrede koden",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('verify-sms-login', {
        body: { phone_number: fullPhone, code: otp }
      });

      const result = data as any;
      
      // Check for error in response data first (backend returned error as data)
      if (result?.error) {
        toast({
          title: "Feil kode",
          description: result.error || "Ugyldig eller utløpt verifiseringskode",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      // Check for edge function invocation errors
      if (error) {
        const msg = formatFunctionsError(error);
        toast({
          title: "Verifisering feilet",
          description: msg,
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

      if (result.user_exists && result.action_link) {
        // Existing user - redirect to magic link for automatic login
        toast({
          title: "Verifisert! ✅",
          description: "Logger deg inn...",
        });
        
        // Redirect to magic link - this will automatically set the session
        window.location.href = result.action_link;
      } else if (result.user_exists) {
        // Fallback if no action_link (shouldn't happen)
        toast({
          title: "Velkommen tilbake! 👋",
          description: "Vennligst logg inn med passordet ditt",
        });
        setStep("password");
      } else {
        // New user - show account linking option first
        setStep("link-account");
      }
    } catch (error: any) {
      console.error('Verification error:', error);
      const msg = formatFunctionsError(error);
      toast({
        title: "Verifisering feilet",
        description: msg,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithPassword = async () => {
    const fullPhone = countryCode + phoneNumber;
    if (!loginPassword) {
      toast({
        title: "Mangler passord",
        description: "Vennligst skriv inn passordet ditt",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        phone: fullPhone,
        password: loginPassword
      });

      if (error) throw error;

      toast({
        title: "Velkommen tilbake! 🎉",
        description: "Du er nå logget inn"
      });
      navigate("/");
    } catch (error: any) {
      toast({
        title: "Innlogging feilet",
        description: error.message || "Feil passord eller telefonnummer",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const linkPhoneToAccount = async () => {
    if (!linkEmail) {
      toast({
        title: "E-post påkrevd",
        description: "Vennligst skriv inn e-postadressen din",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const fullPhone = countryCode + phoneNumber;
      
      const { data: result, error } = await supabase.functions.invoke('link-phone-to-user', {
        body: { 
          phone_number: fullPhone,
          code: otp,
          email: linkEmail,
          redirect_to: window.location.origin
        }
      });

      if (error) throw error;

      if (result.error) {
        throw new Error(result.error);
      }

      if (result.linked && result.action_link) {
        toast({
          title: "Telefon koblet! ✅",
          description: "Logger deg inn...",
        });
        
        // Redirect to magic link for automatic login
        window.location.href = result.action_link;
      }
    } catch (error: any) {
      console.error('Account linking error:', error);
      const errorMessage = formatFunctionsError(error);
      toast({
        title: "Koblingsfeil",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const completeSignup = async () => {
    const fullPhone = countryCode + phoneNumber;
    
    if (!email) {
      toast({
        title: "E-post kreves",
        description: "Vennligst fyll inn e-postadressen din",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            full_name: name,
            phone_number: fullPhone,
            role: 'child'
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
              <div className="flex gap-2">
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="w-32 h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        <span className="flex items-center gap-2">
                          <span className="text-xl">{country.flag}</span>
                          <span>{country.code}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="123 45 678"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                  className="h-12 text-lg flex-1"
                />
              </div>
            </div>
            <Button
              onClick={sendOTP}
              disabled={!phoneNumber || phoneNumber.length < 8 || isLoading || resendCooldownSeconds > 0}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sender...
                </>
              ) : resendCooldownSeconds > 0 ? (
                <>Vent {formatTime(resendCooldownSeconds)}</>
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
              Vi sendte en 6-sifret kode til {countryCode} {phoneNumber}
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
              disabled={isLoading || resendCooldownSeconds > 0}
              className="w-full"
            >
              {resendCooldownSeconds > 0 ? `Send på nytt om ${formatTime(resendCooldownSeconds)}` : 'Send koden på nytt'}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Password Login Step (for existing users)
  if (step === "password") {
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
            <div className="text-5xl mb-4">🔑</div>
            <CardTitle className="text-2xl">Skriv inn passord</CardTitle>
            <CardDescription>
              Telefonnummer verifisert! Logg inn med passordet ditt
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-password">Passord</Label>
              <Input
                id="login-password"
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && loginWithPassword()}
                className="h-12"
              />
            </div>
            <Button
              onClick={loginWithPassword}
              disabled={!loginPassword || isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Logger inn...
                </>
              ) : (
                "Logg inn"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Link Account Step (for existing users without phone)
  if (step === "link-account") {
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
            <div className="text-5xl mb-4">🔗</div>
            <CardTitle className="text-2xl">Koble til eksisterende konto</CardTitle>
            <CardDescription>
              Skriv inn e-postadressen til kontoen din
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="link-email">E-postadresse</Label>
              <Input
                id="link-email"
                type="email"
                value={linkEmail}
                onChange={(e) => setLinkEmail(e.target.value)}
                placeholder="din@epost.no"
                disabled={isLoading}
                className="h-12"
              />
            </div>

            <Button 
              onClick={linkPhoneToAccount}
              disabled={isLoading || !linkEmail}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Kobler til konto...
                </>
              ) : (
                'Koble til kontoen min'
              )}
            </Button>

            <Button 
              onClick={() => setStep('details')}
              variant="ghost"
              className="w-full"
              disabled={isLoading}
            >
              Jeg har ikke en konto
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Additional Details Step (for new users)
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setStep("link-account")}
        className="absolute top-4 left-4"
      >
        <ArrowLeft className="h-5 w-5" />
      </Button>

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
              className="h-12"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">E-post</Label>
            <Input
              id="email"
              type="email"
              placeholder="din@epost.no"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12"
              required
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
              className="h-12"
            />
          </div>
            <Button
              onClick={completeSignup}
              disabled={!name || !email || !password || isLoading}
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
