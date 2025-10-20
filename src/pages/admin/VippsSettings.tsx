import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Smartphone, Save, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

const VippsSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [clientId, setClientId] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [merchantSerialNumber, setMerchantSerialNumber] = useState("");

  // Fetch Vipps settings
  const { data: vippsSettings, isLoading } = useQuery({
    queryKey: ['vipps-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .eq('category', 'auth')
        .eq('setting_key', 'vipps_credentials')
        .single();
      
      if (error && error.code !== 'PGRST116') throw error;
      
      if (data?.setting_value && typeof data.setting_value === 'object' && !Array.isArray(data.setting_value)) {
        const creds = data.setting_value as any;
        setClientId(creds.client_id || "");
        setClientSecret(creds.client_secret || "");
        setMerchantSerialNumber(creds.merchant_serial_number || "");
      }
      
      return data;
    }
  });

  // Save settings mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      const credentials = {
        client_id: clientId,
        client_secret: clientSecret,
        merchant_serial_number: merchantSerialNumber
      };

      const { error } = await supabase
        .from('admin_settings')
        .upsert({
          setting_key: 'vipps_credentials',
          category: 'auth',
          setting_value: credentials,
          updated_at: new Date().toISOString()
        });
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vipps-settings'] });
      queryClient.invalidateQueries({ queryKey: ['auth-settings'] });
      toast({
        title: "Vipps-innstillinger lagret",
        description: "Vipps OAuth er nå konfigurert"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Feil ved lagring",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#FF5B24]" />
            Vipps OAuth Innstillinger
          </h3>
          <p className="text-sm text-muted-foreground">
            Konfigurer Vipps Login for din app
          </p>
        </div>
        <Button
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending || !clientId || !clientSecret}
        >
          {saveMutation.isPending ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Lagrer...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Lagre innstillinger
            </>
          )}
        </Button>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          <strong>Viktig:</strong> Du må først opprette en Vipps-app i Vipps Developer Portal for å få disse nøklene.
        </AlertDescription>
      </Alert>

      <Card>
        <CardHeader>
          <CardTitle>Vipps OAuth Legitimasjon</CardTitle>
          <CardDescription>
            Konfigurer din Vipps-applikasjon for OAuth-innlogging
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="vipps-client-id">Client ID</Label>
            <Input
              id="vipps-client-id"
              type="text"
              placeholder="Din Vipps Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vipps-client-secret">Client Secret</Label>
            <Input
              id="vipps-client-secret"
              type="password"
              placeholder="Din Vipps Client Secret"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="vipps-merchant-serial">Merchant Serial Number (MSN)</Label>
            <Input
              id="vipps-merchant-serial"
              type="text"
              placeholder="123456"
              value={merchantSerialNumber}
              onChange={(e) => setMerchantSerialNumber(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Slik konfigurerer du Vipps Login</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm text-muted-foreground">
            <li>Gå til <a href="https://portal.vipps.no" target="_blank" rel="noopener noreferrer" className="text-primary underline">Vipps Developer Portal</a></li>
            <li>Opprett en ny applikasjon eller velg eksisterende</li>
            <li>Aktiver "Vipps Login" API</li>
            <li>Konfigurer redirect URI: <code className="bg-muted px-2 py-1 rounded">{window.location.origin}/auth/vipps/callback</code></li>
            <li>Hent Client ID, Client Secret og Merchant Serial Number</li>
            <li>Lim inn verdiene i feltene ovenfor og klikk "Lagre innstillinger"</li>
            <li>Aktiver Vipps-innlogging i "Autentiseringsinnstillinger"</li>
          </ol>
        </CardContent>
      </Card>
    </div>
  );
};

export default VippsSettings;
