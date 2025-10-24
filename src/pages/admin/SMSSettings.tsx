import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { MessageSquare, Save, Send } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

const SMSSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState({
    account_sid: '',
    auth_token: '',
    phone_number: '',
  });
  const [testPhone, setTestPhone] = useState('');
  const [isTesting, setIsTesting] = useState(false);
  const [resetPhone, setResetPhone] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [phoneError, setPhoneError] = useState('');

  const { isLoading } = useQuery({
    queryKey: ['sms-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .eq('category', 'sms')
        .eq('setting_key', 'twilio_config')
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      if (data?.setting_value) {
        const config = data.setting_value as any;
        setSettings({
          account_sid: config.account_sid || '',
          auth_token: config.auth_token || '',
          phone_number: config.phone_number || '',
        });
      }

      return data;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      // Validate E.164 format for phone_number
      const phoneRegex = /^\+\d{8,15}$/;
      if (settings.phone_number && !phoneRegex.test(settings.phone_number.trim())) {
        setPhoneError('Telefonnummeret må være i E.164-format (starter med +, deretter 8-15 siffer). Eksempel: +12295551111');
        throw new Error('Ugyldig telefonnummer-format');
      }
      setPhoneError('');

      const { data: { user } } = await supabase.auth.getUser();

      await supabase.from('admin_settings').upsert({
        setting_key: 'twilio_config',
        setting_value: settings,
        category: 'sms',
        updated_by: user?.id,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'category,setting_key' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sms-settings'] });
      toast({ title: 'SMS-innstillinger lagret' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const handleTestSMS = async () => {
    if (!testPhone) {
      toast({
        title: 'Mangler telefonnummer',
        description: 'Vennligst oppgi et telefonnummer for test',
        variant: 'destructive',
      });
      return;
    }

    setIsTesting(true);
    try {
      const response = await supabase.functions.invoke('send-sms-verification', {
        body: { phone_number: testPhone.replace(/\s/g, '') },
      });

      if (response.error) throw response.error;

      toast({
        title: 'Test-SMS sendt! ✓',
        description: `En test-SMS ble sendt til ${testPhone}`,
      });
    } catch (error: any) {
      // Try to surface helpful error details coming back from the Edge Function/Twilio
      let description = 'Kunne ikke sende test-SMS';
      try {
        const body = error?.context?.body ?? error?.message;
        let payload: any = body;
        if (typeof body === 'string') {
          try { payload = JSON.parse(body); } catch { /* body not JSON */ }
        }
        const p: any = payload || {};

        if (p?.remainingSeconds) {
          description = `${p?.error || 'For mange forsøk'}. Prøv igjen om ${p.remainingSeconds} sek.`;
        } else if (p?.status === 503 || /ikke konfigurert/i.test(p?.error || '')) {
          description = p?.error || 'SMS-tjenesten er ikke konfigurert. Sjekk innstillingene og lagre på nytt.';
        } else if (p?.code === 20003 || p?.status === 401 || /authenticate/i.test(p?.message || '')) {
          description = 'Twilio-autentisering feilet. Kontroller Account SID og Auth Token. (Feilkode 20003)';
        } else if (p?.code === 21211 || /not a valid phone number/i.test(p?.message || '')) {
          description = 'Mottaker-nummeret er ugyldig. Bruk internasjonalt format, f.eks. +47XXXXXXXX.';
        } else if (p?.code === 21606 || /From phone number.*valid.*SMS/i.test(p?.message || '')) {
          description = 'Fra-nummeret er ikke SMS-aktivert eller ikke kjøpt/verifisert i Twilio.';
        } else if (p?.code === 21660 || /Mismatch between the 'From' number/i.test(p?.message || '')) {
          description = 'Avsender-nummeret passer ikke med kontoen. Bruk det kjøpte Twilio-nummeret satt i SMS-innstillinger.';
        } else if (p?.error) {
          description = typeof p.error === 'string' ? p.error : JSON.stringify(p.error);
        } else if (p?.message) {
          description = p.message;
        }

        if (p?.more_info && typeof p.more_info === 'string') {
          description += ` — Mer info: ${p.more_info}`;
        }
        if (p?.code && !/Feilkode/.test(description)) {
          description += ` (Twilio-kode: ${p.code}${p?.status ? `, status: ${p.status}` : ''})`;
        }
      } catch {/* ignore parse errors */}

      toast({
        title: 'Feil ved sending',
        description,
        variant: 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleResetCooldown = async () => {
    if (!resetPhone) {
      toast({
        title: 'Mangler telefonnummer',
        description: 'Oppgi telefonnummeret du vil nullstille cooldown for',
        variant: 'destructive',
      });
      return;
    }
    setIsResetting(true);
    try {
      const response = await supabase.functions.invoke('reset-sms-cooldown', {
        body: { phone_number: resetPhone.replace(/\s/g, '') },
      });
      if (response.error) throw response.error;
      toast({
        title: 'Cooldown nullstilt',
        description: `Du kan nå sende ny SMS til ${resetPhone}`,
      });
    } catch (error: any) {
      let description = error?.message || 'Kunne ikke nullstille cooldown';
      try {
        const body = error?.context?.body ?? error?.message;
        let p: any = body;
        if (typeof body === 'string') {
          try { p = JSON.parse(body); } catch {}
        }
        if (p?.error) description = typeof p.error === 'string' ? p.error : JSON.stringify(p.error);
        if (p?.message) description = p.message;
      } catch {}
      toast({
        title: 'Feil',
        description,
        variant: 'destructive',
      });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">SMS-innstillinger</h2>
          <p className="text-muted-foreground">Konfigurer Twilio for SMS-verifisering</p>
        </div>
        <Button onClick={() => saveSettingsMutation.mutate()}>
          <Save className="h-4 w-4 mr-2" />
          Lagre
        </Button>
      </div>

      <Alert>
        <MessageSquare className="h-4 w-4" />
        <AlertDescription>
          Du trenger en Twilio-konto for å sende SMS. Opprett konto på{' '}
          <a
            href="https://www.twilio.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium underline"
          >
            twilio.com
          </a>
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Twilio-konfigurasjon
          </CardTitle>
          <CardDescription>
            Legg inn dine Twilio API-detaljer fra Twilio Console
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Account SID</Label>
            <Input
              type="text"
              value={settings.account_sid}
              onChange={(e) => setSettings({ ...settings, account_sid: e.target.value })}
              placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
            />
            <p className="text-xs text-muted-foreground">
              Finnes i Twilio Console under Account Info
            </p>
          </div>

          <div className="space-y-2">
            <Label>Auth Token</Label>
            <Input
              type="password"
              value={settings.auth_token}
              onChange={(e) => setSettings({ ...settings, auth_token: e.target.value })}
              placeholder="********************************"
            />
            <p className="text-xs text-muted-foreground">
              Hemmelig nøkkel fra Twilio Console
            </p>
            {settings.auth_token.trim().startsWith('AC') && (
              <Alert>
                <AlertDescription>
                  Dette ser ut som en Account SID (starter med "AC"), ikke Auth Token. Lim inn Twilio Auth Token her.
                </AlertDescription>
              </Alert>
            )}
          </div>

          <div className="space-y-2">
            <Label>Twilio Phone Number</Label>
            <Input
              type="tel"
              value={settings.phone_number}
              onChange={(e) => {
                setSettings({ ...settings, phone_number: e.target.value });
                setPhoneError('');
              }}
              placeholder="+12295551111"
              className={phoneError ? 'border-destructive' : ''}
            />
            <p className="text-xs text-muted-foreground">
              Må være i E.164-format (starter med +, deretter 8-15 siffer)
            </p>
            {phoneError && (
              <Alert variant="destructive">
                <AlertDescription>{phoneError}</AlertDescription>
              </Alert>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Test SMS</CardTitle>
          <CardDescription>
            Send en test-SMS for å sjekke at konfigurasjonen fungerer
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="tel"
              placeholder="+47 XXX XX XXX"
              value={testPhone}
              onChange={(e) => setTestPhone(e.target.value)}
            />
            <Button onClick={handleTestSMS} disabled={isTesting}>
              {isTesting ? (
                'Sender...'
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send test
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Nullstill SMS-cooldown (testhjelp)</CardTitle>
          <CardDescription>
            Sletter nylige verifiseringsforsøk for et nummer slik at 5-minutters sperren oppheves for testing.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="tel"
              placeholder="+47 XXX XX XXX"
              value={resetPhone}
              onChange={(e) => setResetPhone(e.target.value)}
            />
            <Button onClick={handleResetCooldown} disabled={isResetting}>
              {isResetting ? 'Nullstiller...' : 'Nullstill'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SMSSettings;
