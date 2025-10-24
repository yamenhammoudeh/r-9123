import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { VerifiedBadge } from '@/components/VerifiedBadge';
import { Loader2, Phone, Shield, Clock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface PhoneVerificationProps {
  phoneNumber?: string;
  isVerified?: boolean;
  onVerified?: () => void;
}

export const PhoneVerification = ({ phoneNumber: initialPhone, isVerified, onVerified }: PhoneVerificationProps) => {
  const { toast } = useToast();
  const [phoneNumber, setPhoneNumber] = useState(initialPhone || '');
  const [code, setCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isVerifying, setIsVerifying] = useState(false);

  // Parse and simplify error messages from backend functions (Twilio, config, rate limits)
  const formatFunctionsError = (error: any) => {
    try {
      const body = error?.context?.body ?? error?.details ?? error?.message;
      let p: any = body;
      if (typeof body === 'string') { try { p = JSON.parse(body); } catch {} }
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
      } else if (error?.status === 429 || p?.status === 429 || p?.remainingSeconds) {
        description = p?.remainingSeconds
          ? `For mange forsøk. Vent ${Math.ceil(Number(p.remainingSeconds) / 60)} min før du prøver igjen.`
          : 'For mange forsøk. Vent litt før du prøver igjen.';
      } else if (/credentials|not configured|mangler/i.test(error?.message || '') || /konfigurert/i.test(p?.error || '')) {
        description = 'SMS-tjenesten er ikke riktig konfigurert. Kontroller innstillingene i adminpanelet.';
      } else {
        description = p?.error || p?.message || error?.message || 'Ukjent feil ved sending av SMS.';
      }

      if (p?.more_info && typeof p.more_info === 'string') {
        description += ` — Mer info: ${p.more_info}`;
      }
      if (p?.code) {
        description += ` (Twilio-kode: ${p.code}${p?.status ? `, status: ${p.status}` : ''})`;
      }

      return typeof description === 'string' ? description : JSON.stringify(description);
    } catch {
      return error?.message || 'Kunne ikke sende SMS';
    }
  };
  useEffect(() => {
    if (remainingSeconds > 0) {
      const timer = setTimeout(() => setRemainingSeconds(remainingSeconds - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [remainingSeconds]);

  const formatPhoneNumber = (value: string) => {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.startsWith('47')) {
      const withoutPrefix = cleaned.substring(2);
      return `+47 ${withoutPrefix.substring(0, 3)} ${withoutPrefix.substring(3, 5)} ${withoutPrefix.substring(5, 8)}`.trim();
    }
    return cleaned.startsWith('+') ? value : `+${cleaned}`;
  };

  const handleSendCode = async () => {
    if (!phoneNumber || phoneNumber.length < 8) {
      toast({
        title: 'Ugyldig telefonnummer',
        description: 'Vennligst oppgi et gyldig norsk telefonnummer',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('send-sms-verification', {
        body: { phone_number: phoneNumber.replace(/\s/g, '') },
      });

      if (response.error) {
        if (response.data?.remainingSeconds) {
          setRemainingSeconds(response.data.remainingSeconds);
          toast({
            title: 'For mange forsøk',
            description: `Vennligst vent ${Math.ceil(response.data.remainingSeconds / 60)} minutter før du prøver igjen`,
            variant: 'destructive',
          });
        } else {
          throw response.error;
        }
      } else {
        setCodeSent(true);
        setRemainingSeconds(300); // 5 minutes
        toast({
          title: 'Kode sendt!',
          description: 'Sjekk SMS for verifiseringskoden',
        });
      }
    } catch (error: any) {
      console.error('Error sending code:', error);
      const description = formatFunctionsError(error);
      toast({
        title: 'Kunne ikke sende verifiseringskode',
        description,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (value: string) => {
    if (value.length !== 6) return;

    setIsVerifying(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('verify-phone-code', {
        body: { 
          phone_number: phoneNumber.replace(/\s/g, ''),
          code: value 
        },
      });

      if (response.error) {
        throw response.error;
      }

      toast({
        title: 'Verifisert! 🎉',
        description: 'Telefonnummeret ditt er nå verifisert',
      });

      setCodeSent(false);
      setCode('');
      onVerified?.();

    } catch (error: any) {
      console.error('Error verifying code:', error);
      toast({
        title: 'Ugyldig kode',
        description: 'Verifiseringskoden er ugyldig eller utløpt',
        variant: 'destructive',
      });
      setCode('');
    } finally {
      setIsVerifying(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isVerified) {
    return (
      <Alert className="bg-green-50 border-green-200">
        <Shield className="h-4 w-4 text-green-600" />
        <AlertDescription className="flex items-center gap-2">
          <span>Telefonnummer verifisert</span>
          <VerifiedBadge verified={true} size="sm" />
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="phone" className="flex items-center gap-2">
          <Phone className="h-4 w-4" />
          Telefonnummer
        </Label>
        <div className="flex gap-2">
          <Input
            id="phone"
            type="tel"
            placeholder="+47 XXX XX XXX"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(formatPhoneNumber(e.target.value))}
            disabled={codeSent || isLoading}
            className="flex-1"
          />
          <Button
            onClick={handleSendCode}
            disabled={isLoading || remainingSeconds > 0}
            variant="outline"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : remainingSeconds > 0 ? (
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {formatTime(remainingSeconds)}
              </span>
            ) : (
              'Send kode'
            )}
          </Button>
        </div>
      </div>

      {codeSent && (
        <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
          <Label htmlFor="code">Verifiseringskode (6 siffer)</Label>
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={(value) => {
                setCode(value);
                if (value.length === 6) {
                  handleVerifyCode(value);
                }
              }}
              disabled={isVerifying}
            >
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
          {isVerifying && (
            <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Verifiserer...
            </div>
          )}
        </div>
      )}

      {!isVerified && !codeSent && (
        <Alert className="bg-yellow-50 border-yellow-200">
          <AlertDescription className="text-sm text-yellow-800">
            Verifiser telefonnummeret ditt for å få full tilgang til plattformen
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
