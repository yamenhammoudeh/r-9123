import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, MessageSquare, ArrowLeft, MapPin, KeyRound, User } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";

type SMSAuthStep = "phone" | "otp" | "registration";
type SMSAuthMode = "login" | "recovery";

const COUNTRIES = [
  { code: '+47', name: 'Norge', flag: '🇳🇴' },
  { code: '+46', name: 'Sverige', flag: '🇸🇪' },
  { code: '+45', name: 'Danmark', flag: '🇩🇰' },
  { code: '+93', name: 'Afghanistan', flag: '🇦🇫' },
  { code: '+355', name: 'Albania', flag: '🇦🇱' },
  { code: '+213', name: 'Algeria', flag: '🇩🇿' },
  { code: '+376', name: 'Andorra', flag: '🇦🇩' },
  { code: '+244', name: 'Angola', flag: '🇦🇴' },
  { code: '+54', name: 'Argentina', flag: '🇦🇷' },
  { code: '+374', name: 'Armenia', flag: '🇦🇲' },
  { code: '+61', name: 'Australia', flag: '🇦🇺' },
  { code: '+43', name: 'Austria', flag: '🇦🇹' },
  { code: '+994', name: 'Azerbaijan', flag: '🇦🇿' },
  { code: '+973', name: 'Bahrain', flag: '🇧🇭' },
  { code: '+880', name: 'Bangladesh', flag: '🇧🇩' },
  { code: '+375', name: 'Belarus', flag: '🇧🇾' },
  { code: '+32', name: 'Belgia', flag: '🇧🇪' },
  { code: '+501', name: 'Belize', flag: '🇧🇿' },
  { code: '+229', name: 'Benin', flag: '🇧🇯' },
  { code: '+975', name: 'Bhutan', flag: '🇧🇹' },
  { code: '+591', name: 'Bolivia', flag: '🇧🇴' },
  { code: '+387', name: 'Bosnia-Hercegovina', flag: '🇧🇦' },
  { code: '+267', name: 'Botswana', flag: '🇧🇼' },
  { code: '+55', name: 'Brasil', flag: '🇧🇷' },
  { code: '+673', name: 'Brunei', flag: '🇧🇳' },
  { code: '+359', name: 'Bulgaria', flag: '🇧🇬' },
  { code: '+226', name: 'Burkina Faso', flag: '🇧🇫' },
  { code: '+257', name: 'Burundi', flag: '🇧🇮' },
  { code: '+855', name: 'Kambodsja', flag: '🇰🇭' },
  { code: '+237', name: 'Kamerun', flag: '🇨🇲' },
  { code: '+1', name: 'Canada/USA', flag: '🇨🇦' },
  { code: '+238', name: 'Kapp Verde', flag: '🇨🇻' },
  { code: '+56', name: 'Chile', flag: '🇨🇱' },
  { code: '+86', name: 'Kina', flag: '🇨🇳' },
  { code: '+57', name: 'Colombia', flag: '🇨🇴' },
  { code: '+506', name: 'Costa Rica', flag: '🇨🇷' },
  { code: '+385', name: 'Kroatia', flag: '🇭🇷' },
  { code: '+53', name: 'Cuba', flag: '🇨🇺' },
  { code: '+357', name: 'Kypros', flag: '🇨🇾' },
  { code: '+420', name: 'Tsjekkia', flag: '🇨🇿' },
  { code: '+20', name: 'Egypt', flag: '🇪🇬' },
  { code: '+372', name: 'Estland', flag: '🇪🇪' },
  { code: '+358', name: 'Finland', flag: '🇫🇮' },
  { code: '+33', name: 'Frankrike', flag: '🇫🇷' },
  { code: '+49', name: 'Tyskland', flag: '🇩🇪' },
  { code: '+30', name: 'Hellas', flag: '🇬🇷' },
  { code: '+852', name: 'Hong Kong', flag: '🇭🇰' },
  { code: '+36', name: 'Ungarn', flag: '🇭🇺' },
  { code: '+354', name: 'Island', flag: '🇮🇸' },
  { code: '+91', name: 'India', flag: '🇮🇳' },
  { code: '+62', name: 'Indonesia', flag: '🇮🇩' },
  { code: '+353', name: 'Irland', flag: '🇮🇪' },
  { code: '+972', name: 'Israel', flag: '🇮🇱' },
  { code: '+39', name: 'Italia', flag: '🇮🇹' },
  { code: '+81', name: 'Japan', flag: '🇯🇵' },
  { code: '+82', name: 'Sør-Korea', flag: '🇰🇷' },
  { code: '+371', name: 'Latvia', flag: '🇱🇻' },
  { code: '+370', name: 'Litauen', flag: '🇱🇹' },
  { code: '+352', name: 'Luxembourg', flag: '🇱🇺' },
  { code: '+60', name: 'Malaysia', flag: '🇲🇾' },
  { code: '+356', name: 'Malta', flag: '🇲🇹' },
  { code: '+52', name: 'Mexico', flag: '🇲🇽' },
  { code: '+31', name: 'Nederland', flag: '🇳🇱' },
  { code: '+64', name: 'New Zealand', flag: '🇳🇿' },
  { code: '+234', name: 'Nigeria', flag: '🇳🇬' },
  { code: '+92', name: 'Pakistan', flag: '🇵🇰' },
  { code: '+63', name: 'Filippinene', flag: '🇵🇭' },
  { code: '+48', name: 'Polen', flag: '🇵🇱' },
  { code: '+351', name: 'Portugal', flag: '🇵🇹' },
  { code: '+40', name: 'Romania', flag: '🇷🇴' },
  { code: '+7', name: 'Russland', flag: '🇷🇺' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+421', name: 'Slovakia', flag: '🇸🇰' },
  { code: '+386', name: 'Slovenia', flag: '🇸🇮' },
  { code: '+27', name: 'Sør-Afrika', flag: '🇿🇦' },
  { code: '+34', name: 'Spania', flag: '🇪🇸' },
  { code: '+41', name: 'Sveits', flag: '🇨🇭' },
  { code: '+886', name: 'Taiwan', flag: '🇹🇼' },
  { code: '+66', name: 'Thailand', flag: '🇹🇭' },
  { code: '+90', name: 'Tyrkia', flag: '🇹🇷' },
  { code: '+380', name: 'Ukraina', flag: '🇺🇦' },
  { code: '+971', name: 'De forente arabiske emirater', flag: '🇦🇪' },
  { code: '+44', name: 'Storbritannia', flag: '🇬🇧' },
  { code: '+84', name: 'Vietnam', flag: '🇻🇳' },
];

interface SMSAuthFormProps {
  initialMode?: "login" | "signup";
}

export const SMSAuthForm = ({ initialMode = "login" }: SMSAuthFormProps = {}) => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState<SMSAuthStep>("phone");
  const [mode, setMode] = useState<SMSAuthMode>("login");
  const [isLoading, setIsLoading] = useState(false);
  
  const [countryCode, setCountryCode] = useState("+47");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const formatFunctionsError = (error: any) => {
    try {
      // Supabase function errors typically include the raw JSON body in error.context.body
      const bodyCandidate = error?.context?.body ?? error?.details ?? error?.message;
      let p: any = bodyCandidate;
      if (typeof bodyCandidate === 'string') {
        try { p = JSON.parse(bodyCandidate); } catch { /* ignore */ }
      }
      p = p || {};
      let description = '';

      if (p?.code === 20003 || p?.status === 401 || /authenticate/i.test(p?.message || '')) {
        description = 'SMS-tjenesten er ikke riktig konfigurert.';
      } else if (p?.code === 21408) {
        description = 'SMS til dette landet er ikke aktivert i SMS-tjenesten. Kontakt support.';
      } else if (p?.code === 21211 || /not a valid.*phone number/i.test(p?.message || '')) {
        description = 'Ugyldig telefonnummer. Sjekk at nummeret er korrekt for valgt land.';
      } else if (p?.code === 21606 || /From phone number.*valid.*SMS/i.test(p?.message || '')) {
        description = 'SMS-tjenesten er ikke riktig konfigurert.';
      } else if (error?.status === 429 || p?.status === 429 || p?.remainingSeconds) {
        const secs = Number(p?.remainingSeconds ?? 60);
        description = `Vent ${Math.ceil(secs / 60)} min før du prøver igjen.`;
      } else {
        description = p?.error || p?.message || error?.message || 'Ukjent feil ved sending av SMS.';
      }

      // If available, include the provider error details so we can debug faster
      if (p?.details && typeof p.details === 'string' && !description.includes(p.details)) {
        description += ` (${p.details})`;
      }

      return typeof description === 'string' ? description : JSON.stringify(description);
    } catch {
      return error?.message || 'Kunne ikke sende SMS';
    }
  };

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
      try {
        const body = error?.context?.body ?? error?.details ?? error?.message;
        let p: any = body;
        if (typeof body === 'string') {
          try { p = JSON.parse(body); } catch {}
        }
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
      
      if (result?.error) {
        toast({
          title: "Feil kode",
          description: result.error || "Ugyldig eller utløpt verifiseringskode",
          variant: "destructive",
        });
        setIsLoading(false);
        return;
      }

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

      if (result.user_exists && (result.token_hash || result.action_link)) {
        toast({
          title: mode === "recovery" ? "Gjenopprettet! ✅" : "Verifisert! ✅",
          description: "Logger deg inn...",
        });
        if (result.token_hash) {
          // Log in right here – no redirect through the auth server (needed for the iOS app).
          const { error: otpError } = await supabase.auth.verifyOtp({ token_hash: result.token_hash, type: "magiclink" });
          if (!otpError) {
            window.location.replace("/");
            return;
          }
          console.error("verifyOtp failed, falling back to link:", otpError);
        }
        if (result.action_link) window.location.href = result.action_link;
      } else {
        toast({
          title: "Velkommen! 🎉",
          description: "Fullfør registreringen din",
        });
        setStep("registration");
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

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      toast({
        title: "GPS ikke støttet",
        description: "Din nettleser støtter ikke posisjonstjenester",
        variant: "destructive"
      });
      return;
    }

    setIsGettingLocation(true);
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: lat, longitude: lng } = position.coords;
        setLatitude(lat);
        setLongitude(lng);
        
        try {
          const response = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&accept-language=no`
          );
          const data = await response.json();
          
          if (data.display_name) {
            setAddress(data.display_name);
            toast({
              title: "Posisjon funnet! 📍",
              description: "Adressen din er oppdatert"
            });
          }
        } catch (error) {
          console.error('Reverse geocoding error:', error);
          toast({
            title: "Kunne ikke finne adresse",
            description: "Vennligst skriv inn adressen manuelt",
            variant: "destructive"
          });
        } finally {
          setIsGettingLocation(false);
        }
      },
      () => {
        setIsGettingLocation(false);
        toast({
          title: "Kunne ikke hente posisjon",
          description: "Vennligst skriv inn adressen manuelt",
          variant: "destructive"
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const createAccount = async () => {
    if (!name.trim()) {
      toast({
        title: "Navn påkrevd",
        description: "Vennligst skriv inn navnet ditt",
        variant: "destructive"
      });
      return;
    }

    if (!address.trim()) {
      toast({
        title: "Adresse påkrevd",
        description: "Vennligst skriv inn adressen din",
        variant: "destructive"
      });
      return;
    }

    const fullPhone = countryCode + phoneNumber;
    setIsLoading(true);
    
    try {
      const randomPassword = Math.random().toString(36).slice(-16) + Math.random().toString(36).slice(-16);
      const userEmail = `${fullPhone.replace('+', '')}@sms.lekebytte.no`;
      
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: userEmail,
        password: randomPassword,
        options: {
          data: {
            full_name: name,
            phone_number: fullPhone,
          },
          emailRedirectTo: `${window.location.origin}/`
        }
      });

      if (signUpError) throw signUpError;

      if (authData.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ 
            phone_number: fullPhone,
            full_name: name,
            home_address: address,
            location: address,
            phone_verified: true
          })
          .eq('id', authData.user.id);

        if (profileError) throw profileError;

        toast({
          title: "Velkommen! 🎉",
          description: "Kontoen din er opprettet"
        });

        navigate("/");
      }
    } catch (error: any) {
      console.error('Registration error:', error);
      toast({
        title: "Feil ved registrering",
        description: error.message || "Kunne ikke opprette konto",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetState = () => {
    setStep("phone");
    setOtp("");
    setName("");
    setAddress("");
    setMode("login");
  };

  // Phone Input Step
  if (step === "phone") {
    return (
      <div className="space-y-4">
        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <MessageSquare className="w-6 h-6 text-primary" />
          </div>
          <h3 className="font-semibold text-lg">
            {mode === "recovery"
              ? "Gjenopprett tilgang"
              : initialMode === "signup"
              ? "Opprett konto med SMS"
              : "Logg inn med SMS"}
          </h3>
          <p className="text-sm text-muted-foreground">
            {mode === "recovery"
              ? "Skriv inn telefonnummeret ditt for å gjenopprette tilgangen"
              : "Vi sender deg en 6-sifret kode på SMS"}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Telefonnummer</Label>
          <div className="flex gap-2">
            <Select value={countryCode} onValueChange={setCountryCode}>
              <SelectTrigger className="w-28 h-11">
                <SelectValue>
                  {COUNTRIES.find(c => c.code === countryCode)?.flag || '🌍'} {countryCode}
                </SelectValue>
              </SelectTrigger>
              <SelectContent className="max-h-60">
                {COUNTRIES.map((country, idx) => (
                  <SelectItem key={`${country.code}-${idx}`} value={country.code}>
                    <span className="flex items-center gap-2">
                      <span>{country.flag}</span>
                      <span className="font-medium">{country.name}</span>
                      <span className="text-muted-foreground">({country.code})</span>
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
              className="h-11 text-lg flex-1"
            />
          </div>
        </div>

        <Button
          onClick={sendOTP}
          disabled={!phoneNumber || phoneNumber.length < 8 || isLoading || resendCooldownSeconds > 0}
          className="w-full h-11"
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

        {mode === "login" && (
          <button
            type="button"
            onClick={() => setMode("recovery")}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center justify-center gap-2"
          >
            <KeyRound className="w-4 h-4" />
            Mistet tilgang? Gjenopprett via SMS
          </button>
        )}

        {mode === "recovery" && (
          <button
            type="button"
            onClick={() => setMode("login")}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Tilbake til innlogging
          </button>
        )}
      </div>
    );
  }

  // OTP Verification Step
  if (step === "otp") {
    return (
      <div className="space-y-4">
        <button
          onClick={resetState}
          className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Tilbake
        </button>

        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <KeyRound className="w-6 h-6 text-primary" />
          </div>
          <h3 className="font-semibold text-lg">Skriv inn koden</h3>
          <p className="text-sm text-muted-foreground">
            Vi sendte en 6-sifret kode til <span className="font-medium text-foreground">{countryCode} {phoneNumber}</span>
          </p>
        </div>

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
          className="w-full h-11"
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
      </div>
    );
  }

  // Registration Step: Name + Address (both required)
  if (step === "registration") {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setStep("otp")}
          className="flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Tilbake
        </button>

        <div className="text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <User className="w-6 h-6 text-primary" />
          </div>
          <h3 className="font-semibold text-lg">Fullfør registreringen</h3>
          <p className="text-sm text-muted-foreground">
            Vi trenger navn og adresse for å opprette kontoen din
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="name">
            Fullt navn <span className="text-destructive">*</span>
          </Label>
          <Input
            id="name"
            type="text"
            placeholder="Ditt fulle navn"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="h-11"
          />
        </div>

        <div className="space-y-2">
          <Label>
            Adresse <span className="text-destructive">*</span>
          </Label>
          <GooglePlacesAutocomplete
            value={address}
            onChange={(value, coords) => {
              setAddress(value);
              if (coords) {
                setLatitude(coords.latitude);
                setLongitude(coords.longitude);
              }
            }}
            placeholder="Søk etter adresse..."
            className="h-11"
          />
        </div>

        <Button
          onClick={getCurrentLocation}
          disabled={isGettingLocation}
          variant="outline"
          className="w-full h-11"
        >
          {isGettingLocation ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Henter posisjon...
            </>
          ) : (
            <>
              <MapPin className="mr-2 h-5 w-5" />
              Bruk min nåværende posisjon
            </>
          )}
        </Button>

        <Button
          onClick={createAccount}
          disabled={isLoading || !name.trim() || !address.trim()}
          className="w-full h-11"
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
      </div>
    );
  }

  return null;
};
