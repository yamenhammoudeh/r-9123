import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Shield, Mail, Phone, Chrome, Smartphone } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";

const AuthenticationSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch auth settings
  const { data: authSettings, isLoading } = useQuery({
    queryKey: ['auth-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .eq('category', 'auth');
      
      if (error) throw error;
      
      const settings: Record<string, any> = {};
      data?.forEach(setting => {
        settings[setting.setting_key] = setting.setting_value;
      });
      
      return settings;
    }
  });

  // Update setting mutation
  const updateSetting = useMutation({
    mutationFn: async ({ key, value }: { key: string; value: any }) => {
      const { error } = await supabase
        .from('admin_settings')
        .update({ setting_value: value, updated_at: new Date().toISOString() })
        .eq('category', 'auth')
        .eq('setting_key', key);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['auth-settings'] });
      toast({
        title: "Innstillinger oppdatert",
        description: "Autentiseringsinnstillingene er lagret"
      });
    },
    onError: (error: any) => {
      toast({
        title: "Feil",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleToggleProvider = async (provider: string, enabled: boolean) => {
    await updateSetting.mutateAsync({
      key: `${provider}_enabled`,
      value: { enabled }
    });
  };

  const handleSaveCredentials = async (provider: string, credentials: any) => {
    await updateSetting.mutateAsync({
      key: `${provider}_credentials`,
      value: credentials
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium">Autentiseringsinnstillinger</h3>
        <p className="text-sm text-muted-foreground">
          Administrer hvilke innloggingsmetoder som er tilgjengelige for brukere
        </p>
      </div>

      <Separator />

      {/* Email/Password */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mail className="h-5 w-5" />
              <div>
                <CardTitle>E-post og passord</CardTitle>
                <CardDescription>Standard innlogging med e-post</CardDescription>
              </div>
            </div>
            <Switch
              checked={authSettings?.email_enabled?.enabled ?? true}
              onCheckedChange={(checked) => handleToggleProvider('email', checked)}
              disabled
            />
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            E-post/passord autentisering er alltid aktivert som standard metode.
          </p>
        </CardContent>
      </Card>

      {/* Phone */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5" />
              <div>
                <CardTitle>Telefon autentisering</CardTitle>
                <CardDescription>Logg inn med telefonnummer og SMS OTP</CardDescription>
              </div>
            </div>
            <Switch
              checked={authSettings?.phone_enabled?.enabled ?? false}
              onCheckedChange={(checked) => handleToggleProvider('phone', checked)}
            />
          </div>
        </CardHeader>
        {authSettings?.phone_enabled?.enabled && (
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Telefonautentisering krever en SMS-leverandør konfigurert i backend-innstillingene.
            </p>
          </CardContent>
        )}
      </Card>

      {/* Vipps OAuth */}
      <VippsAuthSettings
        enabled={authSettings?.vipps_enabled?.enabled ?? false}
        onToggle={(checked) => handleToggleProvider('vipps', checked)}
      />

      {/* Google OAuth */}
      <GoogleAuthSettings
        enabled={authSettings?.google_enabled?.enabled ?? false}
        credentials={authSettings?.google_credentials}
        onToggle={(checked) => handleToggleProvider('google', checked)}
        onSave={(creds) => handleSaveCredentials('google', creds)}
      />

      {/* Facebook OAuth */}
      <FacebookAuthSettings
        enabled={authSettings?.facebook_enabled?.enabled ?? false}
        credentials={authSettings?.facebook_credentials}
        onToggle={(checked) => handleToggleProvider('facebook', checked)}
        onSave={(creds) => handleSaveCredentials('facebook', creds)}
      />

      {/* Apple Sign In */}
      <AppleAuthSettings
        enabled={authSettings?.apple_enabled?.enabled ?? false}
        credentials={authSettings?.apple_credentials}
        onToggle={(checked) => handleToggleProvider('apple', checked)}
        onSave={(creds) => handleSaveCredentials('apple', creds)}
      />

      {/* Deep Link Info */}
      <Card>
        <CardHeader>
          <CardTitle>Mobilapp Konfigurasjon</CardTitle>
          <CardDescription>Deep link URL for OAuth på mobil</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div>
            <Label>Custom URL Scheme</Label>
            <Input value="no.toyswap.app://" readOnly className="font-mono text-sm" />
          </div>
          <div>
            <Label>Redirect URL (Web)</Label>
            <Input value={`${window.location.origin}/auth/callback`} readOnly className="font-mono text-sm" />
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Bruk disse URLene når du konfigurerer OAuth-leverandørene dine
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

// Google Auth Settings Component
const GoogleAuthSettings = ({ enabled, credentials, onToggle, onSave }: any) => {
  const [clientId, setClientId] = useState(credentials?.client_id || "");
  const [clientSecret, setClientSecret] = useState(credentials?.client_secret || "");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Chrome className="h-5 w-5" />
            <div>
              <CardTitle>Google Sign-In</CardTitle>
              <CardDescription>OAuth med Google-konto</CardDescription>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </CardHeader>
      {enabled && (
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="google-client-id">Client ID</Label>
            <Input
              id="google-client-id"
              placeholder="Din Google OAuth Client ID"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="google-client-secret">Client Secret</Label>
            <Input
              id="google-client-secret"
              type="password"
              placeholder="Din Google OAuth Client Secret"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
            />
          </div>
          <Button
            onClick={() => onSave({ client_id: clientId, client_secret: clientSecret })}
          >
            Lagre Google-innstillinger
          </Button>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>Slik får du Google OAuth-legitimasjon:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Gå til Google Cloud Console</li>
              <li>Opprett et nytt prosjekt eller velg eksisterende</li>
              <li>Aktiver Google+ API</li>
              <li>Opprett OAuth 2.0 Client ID under Credentials</li>
              <li>Legg til autoriserte redirect URIer</li>
            </ol>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

// Facebook Auth Settings Component
const FacebookAuthSettings = ({ enabled, credentials, onToggle, onSave }: any) => {
  const [appId, setAppId] = useState(credentials?.app_id || "");
  const [appSecret, setAppSecret] = useState(credentials?.app_secret || "");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5" />
            <div>
              <CardTitle>Facebook Login</CardTitle>
              <CardDescription>OAuth med Facebook-konto</CardDescription>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </CardHeader>
      {enabled && (
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="fb-app-id">App ID</Label>
            <Input
              id="fb-app-id"
              placeholder="Din Facebook App ID"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fb-app-secret">App Secret</Label>
            <Input
              id="fb-app-secret"
              type="password"
              placeholder="Din Facebook App Secret"
              value={appSecret}
              onChange={(e) => setAppSecret(e.target.value)}
            />
          </div>
          <Button onClick={() => onSave({ app_id: appId, app_secret: appSecret })}>
            Lagre Facebook-innstillinger
          </Button>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>Slik får du Facebook OAuth-legitimasjon:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Gå til Facebook for Developers</li>
              <li>Opprett en ny app</li>
              <li>Legg til Facebook Login-produkt</li>
              <li>Konfigurer OAuth Redirect URIer</li>
              <li>Hent App ID og App Secret fra innstillinger</li>
            </ol>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

// Apple Auth Settings Component
const AppleAuthSettings = ({ enabled, credentials, onToggle, onSave }: any) => {
  const [serviceId, setServiceId] = useState(credentials?.service_id || "");
  const [teamId, setTeamId] = useState(credentials?.team_id || "");
  const [keyId, setKeyId] = useState(credentials?.key_id || "");
  const [privateKey, setPrivateKey] = useState(credentials?.private_key || "");

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="h-5 w-5" />
            <div>
              <CardTitle>Apple Sign In</CardTitle>
              <CardDescription>OAuth med Apple ID</CardDescription>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </CardHeader>
      {enabled && (
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="apple-service-id">Service ID</Label>
            <Input
              id="apple-service-id"
              placeholder="com.toyswap.app"
              value={serviceId}
              onChange={(e) => setServiceId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apple-team-id">Team ID</Label>
            <Input
              id="apple-team-id"
              placeholder="Din Apple Developer Team ID"
              value={teamId}
              onChange={(e) => setTeamId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apple-key-id">Key ID</Label>
            <Input
              id="apple-key-id"
              placeholder="Din Apple Sign In Key ID"
              value={keyId}
              onChange={(e) => setKeyId(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="apple-private-key">Private Key</Label>
            <Textarea
              id="apple-private-key"
              placeholder="-----BEGIN PRIVATE KEY-----"
              value={privateKey}
              onChange={(e) => setPrivateKey(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
          </div>
          <Button
            onClick={() =>
              onSave({
                service_id: serviceId,
                team_id: teamId,
                key_id: keyId,
                private_key: privateKey,
              })
            }
          >
            Lagre Apple-innstillinger
          </Button>
          <div className="text-xs text-muted-foreground space-y-1">
            <p>Slik får du Apple Sign In-legitimasjon:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Gå til Apple Developer Portal</li>
              <li>Opprett en Service ID for Sign in with Apple</li>
              <li>Opprett en privat nøkkel for Sign in with Apple</li>
              <li>Konfigurer Return URLs</li>
              <li>Hent Team ID, Service ID, Key ID og Private Key</li>
            </ol>
          </div>
        </CardContent>
      )}
    </Card>
  );
};

// Vipps Auth Settings Component
const VippsAuthSettings = ({ enabled, onToggle }: any) => {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-[#FF5B24]" />
            <div>
              <CardTitle>Vipps Login</CardTitle>
              <CardDescription>OAuth med Vipps mobil-ID</CardDescription>
            </div>
          </div>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </CardHeader>
      {enabled && (
        <CardContent className="space-y-2">
          <p className="text-sm text-muted-foreground">
            Vipps er aktivert. Konfigurer API-nøkler i{" "}
            <a href="/admin/vipps-settings" className="text-primary underline">
              Vipps-innstillinger
            </a>
          </p>
        </CardContent>
      )}
    </Card>
  );
};

export default AuthenticationSettings;
