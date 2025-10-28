import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, MessageSquare, ArrowLeft, MapPin } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GooglePlacesAutocomplete } from "@/components/GooglePlacesAutocomplete";
import { DateScrollPicker } from "@/components/ui/date-scroll-picker";
import { format } from "date-fns";

type SMSAuthStep = "phone" | "otp" | "registration-step1" | "email-verification" | "registration-step2" | "registration-step3";

const COUNTRIES = [
  // Nordic countries at top
  { code: '+47', name: 'Norge', flag: '🇳🇴' },
  { code: '+46', name: 'Sverige', flag: '🇸🇪' },
  { code: '+45', name: 'Danmark', flag: '🇩🇰' },
  // Rest of the world alphabetically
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
  { code: '+1', name: 'Canada', flag: '🇨🇦' },
  { code: '+238', name: 'Kapp Verde', flag: '🇨🇻' },
  { code: '+236', name: 'Den sentralafrikanske republikk', flag: '🇨🇫' },
  { code: '+235', name: 'Tsjad', flag: '🇹🇩' },
  { code: '+56', name: 'Chile', flag: '🇨🇱' },
  { code: '+86', name: 'Kina', flag: '🇨🇳' },
  { code: '+57', name: 'Colombia', flag: '🇨🇴' },
  { code: '+269', name: 'Komorene', flag: '🇰🇲' },
  { code: '+242', name: 'Kongo', flag: '🇨🇬' },
  { code: '+506', name: 'Costa Rica', flag: '🇨🇷' },
  { code: '+385', name: 'Kroatia', flag: '🇭🇷' },
  { code: '+53', name: 'Cuba', flag: '🇨🇺' },
  { code: '+357', name: 'Kypros', flag: '🇨🇾' },
  { code: '+420', name: 'Tsjekkia', flag: '🇨🇿' },
  { code: '+243', name: 'Den demokratiske republikken Kongo', flag: '🇨🇩' },
  { code: '+253', name: 'Djibouti', flag: '🇩🇯' },
  { code: '+593', name: 'Ecuador', flag: '🇪🇨' },
  { code: '+20', name: 'Egypt', flag: '🇪🇬' },
  { code: '+503', name: 'El Salvador', flag: '🇸🇻' },
  { code: '+240', name: 'Ekvatorial-Guinea', flag: '🇬🇶' },
  { code: '+291', name: 'Eritrea', flag: '🇪🇷' },
  { code: '+372', name: 'Estland', flag: '🇪🇪' },
  { code: '+251', name: 'Etiopia', flag: '🇪🇹' },
  { code: '+679', name: 'Fiji', flag: '🇫🇯' },
  { code: '+358', name: 'Finland', flag: '🇫🇮' },
  { code: '+33', name: 'Frankrike', flag: '🇫🇷' },
  { code: '+241', name: 'Gabon', flag: '🇬🇦' },
  { code: '+220', name: 'Gambia', flag: '🇬🇲' },
  { code: '+995', name: 'Georgia', flag: '🇬🇪' },
  { code: '+49', name: 'Tyskland', flag: '🇩🇪' },
  { code: '+233', name: 'Ghana', flag: '🇬🇭' },
  { code: '+30', name: 'Hellas', flag: '🇬🇷' },
  { code: '+502', name: 'Guatemala', flag: '🇬🇹' },
  { code: '+224', name: 'Guinea', flag: '🇬🇳' },
  { code: '+245', name: 'Guinea-Bissau', flag: '🇬🇼' },
  { code: '+592', name: 'Guyana', flag: '🇬🇾' },
  { code: '+509', name: 'Haiti', flag: '🇭🇹' },
  { code: '+504', name: 'Honduras', flag: '🇭🇳' },
  { code: '+852', name: 'Hong Kong', flag: '🇭🇰' },
  { code: '+36', name: 'Ungarn', flag: '🇭🇺' },
  { code: '+354', name: 'Island', flag: '🇮🇸' },
  { code: '+91', name: 'India', flag: '🇮🇳' },
  { code: '+62', name: 'Indonesia', flag: '🇮🇩' },
  { code: '+98', name: 'Iran', flag: '🇮🇷' },
  { code: '+964', name: 'Irak', flag: '🇮🇶' },
  { code: '+353', name: 'Irland', flag: '🇮🇪' },
  { code: '+972', name: 'Israel', flag: '🇮🇱' },
  { code: '+39', name: 'Italia', flag: '🇮🇹' },
  { code: '+225', name: 'Elfenbenskysten', flag: '🇨🇮' },
  { code: '+81', name: 'Japan', flag: '🇯🇵' },
  { code: '+962', name: 'Jordan', flag: '🇯🇴' },
  { code: '+7', name: 'Kasakhstan', flag: '🇰🇿' },
  { code: '+254', name: 'Kenya', flag: '🇰🇪' },
  { code: '+965', name: 'Kuwait', flag: '🇰🇼' },
  { code: '+996', name: 'Kirgisistan', flag: '🇰🇬' },
  { code: '+856', name: 'Laos', flag: '🇱🇦' },
  { code: '+371', name: 'Latvia', flag: '🇱🇻' },
  { code: '+961', name: 'Libanon', flag: '🇱🇧' },
  { code: '+266', name: 'Lesotho', flag: '🇱🇸' },
  { code: '+231', name: 'Liberia', flag: '🇱🇷' },
  { code: '+218', name: 'Libya', flag: '🇱🇾' },
  { code: '+423', name: 'Liechtenstein', flag: '🇱🇮' },
  { code: '+370', name: 'Litauen', flag: '🇱🇹' },
  { code: '+352', name: 'Luxembourg', flag: '🇱🇺' },
  { code: '+853', name: 'Macao', flag: '🇲🇴' },
  { code: '+389', name: 'Nord-Makedonia', flag: '🇲🇰' },
  { code: '+261', name: 'Madagaskar', flag: '🇲🇬' },
  { code: '+265', name: 'Malawi', flag: '🇲🇼' },
  { code: '+60', name: 'Malaysia', flag: '🇲🇾' },
  { code: '+960', name: 'Maldivene', flag: '🇲🇻' },
  { code: '+223', name: 'Mali', flag: '🇲🇱' },
  { code: '+356', name: 'Malta', flag: '🇲🇹' },
  { code: '+222', name: 'Mauritania', flag: '🇲🇷' },
  { code: '+230', name: 'Mauritius', flag: '🇲🇺' },
  { code: '+52', name: 'Mexico', flag: '🇲🇽' },
  { code: '+373', name: 'Moldova', flag: '🇲🇩' },
  { code: '+377', name: 'Monaco', flag: '🇲🇨' },
  { code: '+976', name: 'Mongolia', flag: '🇲🇳' },
  { code: '+382', name: 'Montenegro', flag: '🇲🇪' },
  { code: '+212', name: 'Marokko', flag: '🇲🇦' },
  { code: '+258', name: 'Mosambik', flag: '🇲🇿' },
  { code: '+95', name: 'Myanmar', flag: '🇲🇲' },
  { code: '+264', name: 'Namibia', flag: '🇳🇦' },
  { code: '+977', name: 'Nepal', flag: '🇳🇵' },
  { code: '+31', name: 'Nederland', flag: '🇳🇱' },
  { code: '+64', name: 'New Zealand', flag: '🇳🇿' },
  { code: '+505', name: 'Nicaragua', flag: '🇳🇮' },
  { code: '+227', name: 'Niger', flag: '🇳🇪' },
  { code: '+234', name: 'Nigeria', flag: '🇳🇬' },
  { code: '+850', name: 'Nord-Korea', flag: '🇰🇵' },
  { code: '+968', name: 'Oman', flag: '🇴🇲' },
  { code: '+92', name: 'Pakistan', flag: '🇵🇰' },
  { code: '+970', name: 'Palestina', flag: '🇵🇸' },
  { code: '+507', name: 'Panama', flag: '🇵🇦' },
  { code: '+675', name: 'Papua Ny-Guinea', flag: '🇵🇬' },
  { code: '+595', name: 'Paraguay', flag: '🇵🇾' },
  { code: '+51', name: 'Peru', flag: '🇵🇪' },
  { code: '+63', name: 'Filippinene', flag: '🇵🇭' },
  { code: '+48', name: 'Polen', flag: '🇵🇱' },
  { code: '+351', name: 'Portugal', flag: '🇵🇹' },
  { code: '+974', name: 'Qatar', flag: '🇶🇦' },
  { code: '+40', name: 'Romania', flag: '🇷🇴' },
  { code: '+7', name: 'Russland', flag: '🇷🇺' },
  { code: '+250', name: 'Rwanda', flag: '🇷🇼' },
  { code: '+966', name: 'Saudi-Arabia', flag: '🇸🇦' },
  { code: '+221', name: 'Senegal', flag: '🇸🇳' },
  { code: '+381', name: 'Serbia', flag: '🇷🇸' },
  { code: '+248', name: 'Seychellene', flag: '🇸🇨' },
  { code: '+232', name: 'Sierra Leone', flag: '🇸🇱' },
  { code: '+65', name: 'Singapore', flag: '🇸🇬' },
  { code: '+421', name: 'Slovakia', flag: '🇸🇰' },
  { code: '+386', name: 'Slovenia', flag: '🇸🇮' },
  { code: '+252', name: 'Somalia', flag: '🇸🇴' },
  { code: '+27', name: 'Sør-Afrika', flag: '🇿🇦' },
  { code: '+82', name: 'Sør-Korea', flag: '🇰🇷' },
  { code: '+211', name: 'Sør-Sudan', flag: '🇸🇸' },
  { code: '+34', name: 'Spania', flag: '🇪🇸' },
  { code: '+94', name: 'Sri Lanka', flag: '🇱🇰' },
  { code: '+249', name: 'Sudan', flag: '🇸🇩' },
  { code: '+597', name: 'Surinam', flag: '🇸🇷' },
  { code: '+268', name: 'Eswatini', flag: '🇸🇿' },
  { code: '+41', name: 'Sveits', flag: '🇨🇭' },
  { code: '+963', name: 'Syria', flag: '🇸🇾' },
  { code: '+886', name: 'Taiwan', flag: '🇹🇼' },
  { code: '+992', name: 'Tadsjikistan', flag: '🇹🇯' },
  { code: '+255', name: 'Tanzania', flag: '🇹🇿' },
  { code: '+66', name: 'Thailand', flag: '🇹🇭' },
  { code: '+228', name: 'Togo', flag: '🇹🇬' },
  { code: '+216', name: 'Tunisia', flag: '🇹🇳' },
  { code: '+90', name: 'Tyrkia', flag: '🇹🇷' },
  { code: '+993', name: 'Turkmenistan', flag: '🇹🇲' },
  { code: '+256', name: 'Uganda', flag: '🇺🇬' },
  { code: '+380', name: 'Ukraina', flag: '🇺🇦' },
  { code: '+971', name: 'De forente arabiske emirater', flag: '🇦🇪' },
  { code: '+44', name: 'Storbritannia', flag: '🇬🇧' },
  { code: '+1', name: 'USA', flag: '🇺🇸' },
  { code: '+598', name: 'Uruguay', flag: '🇺🇾' },
  { code: '+998', name: 'Usbekistan', flag: '🇺🇿' },
  { code: '+678', name: 'Vanuatu', flag: '🇻🇺' },
  { code: '+58', name: 'Venezuela', flag: '🇻🇪' },
  { code: '+84', name: 'Vietnam', flag: '🇻🇳' },
  { code: '+967', name: 'Jemen', flag: '🇾🇪' },
  { code: '+260', name: 'Zambia', flag: '🇿🇲' },
  { code: '+263', name: 'Zimbabwe', flag: '🇿🇼' },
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
  const [dateOfBirth, setDateOfBirth] = useState<Date>();
  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [resendCooldownSeconds, setResendCooldownSeconds] = useState(0);
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [existingPassword, setExistingPassword] = useState("");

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
      } else {
        // New user - start registration flow
        toast({
          title: "Velkommen! 🎉",
          description: "La oss opprette kontoen din",
        });
        setStep("registration-step1");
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

  const isOldEnough = (dob: Date) => {
    const today = new Date();
    const age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      return age - 1 >= 13;
    }
    return age >= 13;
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
        
        // Reverse geocode using Nominatim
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
      (error) => {
        setIsGettingLocation(false);
        toast({
          title: "Kunne ikke hente posisjon",
          description: "Vennligst gi tilgang til posisjonstjenester eller skriv inn adressen manuelt",
          variant: "destructive"
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const checkEmailExists = async () => {
    setIsLoading(true);
    try {
      // Try to sign in with a dummy password to check if account exists
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: 'dummy_check_password_12345_xyz'
      });
      
      // If we get "Invalid login credentials", the account exists
      // If we get "Email not confirmed" or similar, account exists
      if (error?.message?.includes('Invalid login credentials') || 
          error?.message?.includes('Email not confirmed')) {
        toast({
          title: "Vi fant kontoen din! 🔍",
          description: "Vennligst bekreft med passordet ditt for å koble telefonnummeret",
        });
        setStep("email-verification");
      } else {
        // Account doesn't exist, continue normal registration
        setStep("registration-step2");
      }
    } catch (error: any) {
      console.error('Email check error:', error);
      // On any error, assume new user and continue
      setStep("registration-step2");
    } finally {
      setIsLoading(false);
    }
  };

  const linkPhoneToExistingAccount = async () => {
    const fullPhone = countryCode + phoneNumber;
    setIsLoading(true);
    
    try {
      // Try to login with the email and password
      const { error: loginError, data } = await supabase.auth.signInWithPassword({
        email,
        password: existingPassword
      });
      
      if (loginError) {
        toast({
          title: "Feil passord",
          description: "Passordet er feil. Prøv igjen eller tilbakestill passordet.",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }

      // Login successful, update profile with phone number
      if (data.user) {
        await supabase.from('profiles').update({
          phone_number: fullPhone,
          phone_verified: true
        }).eq('id', data.user.id);
        
        toast({
          title: "Telefonnummer koblet! 📱✅",
          description: "Du er nå logget inn"
        });
        navigate("/");
      }
    } catch (error: any) {
      toast({
        title: "Noe gikk galt",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetPasswordForEmail = async () => {
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth`
      });
      
      if (error) throw error;
      
      toast({
        title: "E-post sendt! 📧",
        description: `Vi sendte en tilbakestillings-lenke til ${email}`
      });
    } catch (error: any) {
      toast({
        title: "Kunne ikke sende e-post",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const completeSignup = async () => {
    const fullPhone = countryCode + phoneNumber;
    
    if (!name || !email || !password || !dateOfBirth || !address) {
      toast({
        title: "Manglende informasjon",
        description: "Vennligst fyll inn alle feltene",
        variant: "destructive"
      });
      return;
    }

    if (!isOldEnough(dateOfBirth)) {
      toast({
        title: "Alderskrav",
        description: "Du må være minst 13 år gammel for å bruke Lekebytte",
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
            date_of_birth: format(dateOfBirth, 'yyyy-MM-dd'),
            home_address: address,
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
                  <SelectTrigger className="w-36 h-12">
                    <span className="flex items-center gap-2">
                      <span className="emoji-flag text-xl">
                        {COUNTRIES.find(c => c.code === countryCode)?.flag || '🌍'}
                      </span>
                      <span className="font-medium">{countryCode}</span>
                    </span>
                    <SelectValue className="sr-only" placeholder={countryCode} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {COUNTRIES.map((country) => (
                      <SelectItem key={country.code} value={country.code}>
                        <span className="flex items-center gap-2">
                          <span className="emoji-flag text-xl">{country.flag}</span>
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

  // Registration Step 1: Name, Email, Password
  if (step === "registration-step1") {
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
            <div className="text-5xl mb-4">👤</div>
            <CardTitle className="text-2xl">Opprett konto</CardTitle>
            <CardDescription>
              Steg 1 av 3 - Grunnleggende informasjon
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Fullt navn</Label>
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
              <Label htmlFor="email">E-postadresse</Label>
              <Input
                id="email"
                type="email"
                placeholder="din@epost.no"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Opprett passord</Label>
              <Input
                id="password"
                type="password"
                placeholder="Minst 6 tegn"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-12"
              />
            </div>
            <Button
              onClick={() => {
                if (!name || !email || !password) {
                  toast({
                    title: "Manglende felt",
                    description: "Vennligst fyll inn alle feltene",
                    variant: "destructive"
                  });
                  return;
                }
                if (password.length < 6) {
                  toast({
                    title: "For kort passord",
                    description: "Passordet må være minst 6 tegn",
                    variant: "destructive"
                  });
                  return;
                }
                checkEmailExists();
              }}
              disabled={!name || !email || !password || isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sjekker...
                </>
              ) : (
                "Neste"
              )}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Email Verification Step: For existing users
  if (step === "email-verification") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep("registration-step1")}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="text-5xl mb-4">🔑</div>
            <CardTitle className="text-2xl">Vi fant en eksisterende konto!</CardTitle>
            <CardDescription>
              Skriv inn passordet ditt for å koble telefonnummeret til kontoen din
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="existing-email">E-postadresse</Label>
              <Input
                id="existing-email"
                type="email"
                value={email}
                disabled
                className="h-12 bg-muted"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="existing-password">Passord</Label>
              <Input
                id="existing-password"
                type="password"
                placeholder="Ditt eksisterende passord"
                value={existingPassword}
                onChange={(e) => setExistingPassword(e.target.value)}
                className="h-12"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && existingPassword) {
                    linkPhoneToExistingAccount();
                  }
                }}
              />
            </div>
            <Button
              onClick={linkPhoneToExistingAccount}
              disabled={!existingPassword || isLoading}
              className="w-full h-12 text-base"
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Kobler til...
                </>
              ) : (
                "Koble til konto"
              )}
            </Button>
            <Button
              variant="ghost"
              onClick={resetPasswordForEmail}
              disabled={isLoading}
              className="w-full"
            >
              Glemt passord?
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Registration Step 2: Date of Birth
  if (step === "registration-step2") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep("registration-step1")}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="text-5xl mb-4">🎂</div>
            <CardTitle className="text-2xl">Når er du født?</CardTitle>
            <CardDescription>
              Steg 2 av 3 - Du må være minst 13 år gammel
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Fødselsdato</Label>
              <DateScrollPicker
                value={dateOfBirth}
                onSelect={setDateOfBirth}
                minYear={1900}
                maxYear={new Date().getFullYear()}
              />
            </div>
            <Button
              onClick={() => {
                if (!dateOfBirth) {
                  toast({
                    title: "Velg fødselsdato",
                    description: "Vennligst velg fødselsdatoen din",
                    variant: "destructive"
                  });
                  return;
                }
                if (!isOldEnough(dateOfBirth)) {
                  toast({
                    title: "Alderskrav",
                    description: "Du må være minst 13 år gammel for å bruke Lekebytte",
                    variant: "destructive"
                  });
                  return;
                }
                setStep("registration-step3");
              }}
              disabled={!dateOfBirth}
              className="w-full h-12 text-base"
            >
              Neste
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Registration Step 3: Address
  if (step === "registration-step3") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 p-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setStep("registration-step2")}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <Card className="w-full max-w-md shadow-xl">
          <CardHeader className="text-center">
            <div className="text-5xl mb-4">📍</div>
            <CardTitle className="text-2xl">Hvor bor du?</CardTitle>
            <CardDescription>
              Steg 3 av 3 - Dette hjelper oss å finne leker i nærheten
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Adresse</Label>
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
                className="h-12"
              />
            </div>
            <Button
              onClick={getCurrentLocation}
              disabled={isGettingLocation}
              variant="outline"
              className="w-full h-12"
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
              onClick={completeSignup}
              disabled={!address || isLoading}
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
  }

  // Phone input step (default fallback)
  return null;
};
