import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Mail, Save, Send } from 'lucide-react';

const EmailSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState({
    provider: 'resend',
    resend_api_key: '',
    resend_from_email: 'noreply@toyswap.no',
    resend_from_name: 'ToySwap',
    smtp_host: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    smtp_use_tls: true,
  });
  const [testEmail, setTestEmail] = useState('');

  const { isLoading } = useQuery({
    queryKey: ['email-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings' as any)
        .select('*')
        .eq('category', 'email');

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach((item: any) => {
        settingsMap[item.setting_key] = item.setting_value;
      });

      setSettings({
        provider: settingsMap.email_provider || 'resend',
        resend_api_key: settingsMap.resend_api_key || '',
        resend_from_email: settingsMap.resend_from_email || 'noreply@toyswap.no',
        resend_from_name: settingsMap.resend_from_name || 'ToySwap',
        smtp_host: settingsMap.smtp_host || '',
        smtp_port: settingsMap.smtp_port || 587,
        smtp_username: settingsMap.smtp_username || '',
        smtp_password: settingsMap.smtp_password || '',
        smtp_use_tls: settingsMap.smtp_use_tls ?? true,
      });

      return data;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();

      for (const [key, value] of Object.entries(settings)) {
        await supabase.from('admin_settings' as any).upsert({
          setting_key: key === 'provider' ? 'email_provider' : key,
          setting_value: value,
          category: 'email',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'setting_key' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-settings'] });
      toast({ title: 'E-post innstillinger lagret' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const sendTestEmailMutation = useMutation({
    mutationFn: async () => {
      // This would call an edge function to send test email
      const { error } = await supabase.functions.invoke('send-test-email', {
        body: { email: testEmail },
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast({ title: 'Test e-post sendt!' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Mail className="h-7 w-7" />
            E-post Konfigurasjon
          </h2>
          <p className="text-muted-foreground">Konfigurer e-posttjeneste</p>
        </div>
        <Button onClick={() => saveSettingsMutation.mutate()}>
          <Save className="h-4 w-4 mr-2" />
          Lagre innstillinger
        </Button>
      </div>

      <Tabs value={settings.provider} onValueChange={(value) => setSettings({ ...settings, provider: value })}>
        <TabsList>
          <TabsTrigger value="resend">Resend</TabsTrigger>
          <TabsTrigger value="smtp">SMTP</TabsTrigger>
        </TabsList>

        <TabsContent value="resend">
          <Card>
            <CardHeader>
              <CardTitle>Resend Konfigurasjon</CardTitle>
              <CardDescription>Bruk Resend for enkel e-postutsendelse</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>API Nøkkel</Label>
                <Input
                  type="password"
                  value={settings.resend_api_key}
                  onChange={(e) => setSettings({ ...settings, resend_api_key: e.target.value })}
                  placeholder="re_..."
                />
                <p className="text-sm text-muted-foreground">
                  Få API nøkkel fra{' '}
                  <a href="https://resend.com/api-keys" target="_blank" className="underline">
                    resend.com/api-keys
                  </a>
                </p>
              </div>
              <div className="space-y-2">
                <Label>Avsender E-post</Label>
                <Input
                  value={settings.resend_from_email}
                  onChange={(e) =>
                    setSettings({ ...settings, resend_from_email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Avsender Navn</Label>
                <Input
                  value={settings.resend_from_name}
                  onChange={(e) => setSettings({ ...settings, resend_from_name: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="smtp">
          <Card>
            <CardHeader>
              <CardTitle>SMTP Konfigurasjon</CardTitle>
              <CardDescription>Bruk din egen SMTP server</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Host</Label>
                  <Input
                    value={settings.smtp_host}
                    onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                    placeholder="smtp.gmail.com"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Port</Label>
                  <Input
                    type="number"
                    value={settings.smtp_port}
                    onChange={(e) =>
                      setSettings({ ...settings, smtp_port: parseInt(e.target.value) || 587 })
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Brukernavn</Label>
                <Input
                  value={settings.smtp_username}
                  onChange={(e) => setSettings({ ...settings, smtp_username: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Passord</Label>
                <Input
                  type="password"
                  value={settings.smtp_password}
                  onChange={(e) => setSettings({ ...settings, smtp_password: e.target.value })}
                />
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.smtp_use_tls}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, smtp_use_tls: checked })
                  }
                />
                <Label>Bruk TLS/SSL</Label>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Test E-post</CardTitle>
          <CardDescription>Send en test e-post for å verifisere oppsettet</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="din@epost.no"
              className="flex-1"
            />
            <Button onClick={() => sendTestEmailMutation.mutate()}>
              <Send className="h-4 w-4 mr-2" />
              Send test
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmailSettings;
