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
import { CreditCard, Wallet, DollarSign, Save } from 'lucide-react';

const PaymentSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [settings, setSettings] = useState({
    stripe_enabled: false,
    stripe_publishable_key: '',
    stripe_secret_key: '',
    vipps_enabled: false,
    vipps_client_id: '',
    vipps_client_secret: '',
    vipps_merchant_serial_number: '',
    paypal_enabled: false,
    paypal_client_id: '',
    paypal_secret: '',
    test_mode: true,
  });

  const { isLoading } = useQuery({
    queryKey: ['payment-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings' as any)
        .select('*')
        .eq('category', 'payment');

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach((item: any) => {
        settingsMap[item.setting_key] = item.setting_value;
      });

      setSettings({
        stripe_enabled: settingsMap.stripe_enabled || false,
        stripe_publishable_key: settingsMap.stripe_publishable_key || '',
        stripe_secret_key: settingsMap.stripe_secret_key || '',
        vipps_enabled: settingsMap.vipps_enabled || false,
        vipps_client_id: settingsMap.vipps_client_id || '',
        vipps_client_secret: settingsMap.vipps_client_secret || '',
        vipps_merchant_serial_number: settingsMap.vipps_merchant_serial_number || '',
        paypal_enabled: settingsMap.paypal_enabled || false,
        paypal_client_id: settingsMap.paypal_client_id || '',
        paypal_secret: settingsMap.paypal_secret || '',
        test_mode: settingsMap.test_mode ?? true,
      });

      return data;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();

      for (const [key, value] of Object.entries(settings)) {
        await supabase.from('admin_settings' as any).upsert({
          setting_key: key,
          setting_value: value,
          category: 'payment',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'setting_key' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payment-settings'] });
      toast({ title: 'Innstillinger lagret' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Betalingsinnstillinger</h2>
          <p className="text-muted-foreground">Konfigurer betalingsgateways for coin-kjøp</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Switch
              checked={settings.test_mode}
              onCheckedChange={(checked) => setSettings({ ...settings, test_mode: checked })}
            />
            <Label>Test-modus</Label>
          </div>
          <Button onClick={() => saveSettingsMutation.mutate()}>
            <Save className="h-4 w-4 mr-2" />
            Lagre alle
          </Button>
        </div>
      </div>

      <Tabs defaultValue="stripe">
        <TabsList>
          <TabsTrigger value="stripe">Stripe</TabsTrigger>
          <TabsTrigger value="vipps">Vipps</TabsTrigger>
          <TabsTrigger value="paypal">PayPal</TabsTrigger>
        </TabsList>

        <TabsContent value="stripe">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Stripe
                  </CardTitle>
                  <CardDescription>Kredittkort og debetkort betalinger</CardDescription>
                </div>
                <Switch
                  checked={settings.stripe_enabled}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, stripe_enabled: checked })
                  }
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Publishable Key</Label>
                <Input
                  type="text"
                  value={settings.stripe_publishable_key}
                  onChange={(e) =>
                    setSettings({ ...settings, stripe_publishable_key: e.target.value })
                  }
                  placeholder="pk_test_..."
                />
              </div>
              <div className="space-y-2">
                <Label>Secret Key</Label>
                <Input
                  type="password"
                  value={settings.stripe_secret_key}
                  onChange={(e) =>
                    setSettings({ ...settings, stripe_secret_key: e.target.value })
                  }
                  placeholder="sk_test_..."
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="vipps">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Wallet className="h-5 w-5" />
                    Vipps
                  </CardTitle>
                  <CardDescription>Norsk mobilbetaling</CardDescription>
                </div>
                <Switch
                  checked={settings.vipps_enabled}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, vipps_enabled: checked })
                  }
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Client ID</Label>
                <Input
                  type="text"
                  value={settings.vipps_client_id}
                  onChange={(e) => setSettings({ ...settings, vipps_client_id: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Client Secret</Label>
                <Input
                  type="password"
                  value={settings.vipps_client_secret}
                  onChange={(e) =>
                    setSettings({ ...settings, vipps_client_secret: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Merchant Serial Number</Label>
                <Input
                  type="text"
                  value={settings.vipps_merchant_serial_number}
                  onChange={(e) =>
                    setSettings({ ...settings, vipps_merchant_serial_number: e.target.value })
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="paypal">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5" />
                    PayPal
                  </CardTitle>
                  <CardDescription>PayPal betalinger</CardDescription>
                </div>
                <Switch
                  checked={settings.paypal_enabled}
                  onCheckedChange={(checked) =>
                    setSettings({ ...settings, paypal_enabled: checked })
                  }
                />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Client ID</Label>
                <Input
                  type="text"
                  value={settings.paypal_client_id}
                  onChange={(e) => setSettings({ ...settings, paypal_client_id: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Secret</Label>
                <Input
                  type="password"
                  value={settings.paypal_secret}
                  onChange={(e) => setSettings({ ...settings, paypal_secret: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PaymentSettings;
