import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, Download, Trash2, Loader2, Facebook, Instagram, Twitter, Linkedin } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import ConsentDialog from "@/components/ConsentDialog";

type SocialProvider = 'google' | 'facebook' | 'instagram' | 'twitter' | 'linkedin' | 'tiktok';

export const ContactImportSettings = () => {
  const [importing, setImporting] = useState<SocialProvider | null>(null);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<SocialProvider>('google');

  const handleSocialImport = async (provider: SocialProvider) => {
    setSelectedProvider(provider);
    setConsentOpen(true);
  };

  const handleConsentGranted = async () => {
    setImporting(selectedProvider);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const provider = selectedProvider;
      
      // Get provider-specific client ID from admin settings
      const { data: settings } = await supabase
        .from('admin_settings')
        .select('setting_value')
        .eq('setting_key', `${provider}_client_id`)
        .single();

      const clientId = settings?.setting_value || '';
      
      if (!clientId) {
        toast.error(`${provider.charAt(0).toUpperCase() + provider.slice(1)} er ikke konfigurert`);
        setImporting(null);
        return;
      }

      // Build OAuth URL based on provider
      let authUrl = '';
      let redirectUri = `${window.location.origin}/auth/${provider}/callback`;
      
      switch (provider) {
        case 'google':
          authUrl = `https://accounts.google.com/o/oauth2/v2/auth?` +
            `client_id=${clientId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&response_type=token` +
            `&scope=${encodeURIComponent('https://www.googleapis.com/auth/contacts.readonly')}`;
          break;
        
        case 'facebook':
          authUrl = `https://www.facebook.com/v18.0/dialog/oauth?` +
            `client_id=${clientId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&scope=user_friends,email`;
          break;
        
        case 'instagram':
          toast.error("Instagram støtter ikke kontaktimport via API");
          setImporting(null);
          return;
        
        case 'twitter':
          toast.error("Twitter OAuth krever backend-konfigurasjon");
          setImporting(null);
          return;
        
        case 'linkedin':
          authUrl = `https://www.linkedin.com/oauth/v2/authorization?` +
            `client_id=${clientId}` +
            `&redirect_uri=${encodeURIComponent(redirectUri)}` +
            `&response_type=code` +
            `&scope=r_liteprofile%20r_emailaddress`;
          break;
        
        case 'tiktok':
          toast.error("TikTok støtter ikke kontaktimport");
          setImporting(null);
          return;
      }

      // Open OAuth popup
      const width = 500;
      const height = 600;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      const popup = window.open(
        authUrl,
        `${provider} Sign In`,
        `width=${width},height=${height},left=${left},top=${top}`
      );

      // Listen for OAuth callback
      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === `${provider}-oauth-success`) {
          window.removeEventListener('message', handleMessage);
          popup?.close();
          
          const { data, error } = await supabase.functions.invoke('import-contacts', {
            body: { 
              access_token: event.data.accessToken,
              provider
            }
          });

          if (error) throw error;

          toast.success(`Importert ${data.total_fetched} kontakter, fant ${data.total_matched} venner!`);
        } else if (event.data.type === `${provider}-oauth-error`) {
          window.removeEventListener('message', handleMessage);
          throw new Error(event.data.error);
        }
      };

      window.addEventListener('message', handleMessage);

    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setImporting(null);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not authenticated");

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/privacy-export`,
        {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lekebytte-data-${new Date().toISOString()}.json`;
      a.click();
      
      toast.success("Data eksportert!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const { data, error } = await supabase.functions.invoke('privacy-delete');
      
      if (error) throw error;

      toast.success("Alle kontaktdata er slettet");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <ConsentDialog
        open={consentOpen}
        onOpenChange={setConsentOpen}
        onConsent={handleConsentGranted}
        scope="contacts.readonly"
        purpose="Importer kontakter for å finne venner som allerede bruker appen"
      />
      
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Importer venner</CardTitle>
            <CardDescription>
              Finn venner på Lekebytte ved å importere kontakter fra sosiale medier
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => handleSocialImport('google')}
                disabled={!!importing}
                variant="outline"
                className="w-full"
              >
                {importing === 'google' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {importing !== 'google' && <Upload className="mr-2 h-4 w-4" />}
                Google
              </Button>
              
              <Button
                onClick={() => handleSocialImport('facebook')}
                disabled={!!importing}
                variant="outline"
                className="w-full"
              >
                {importing === 'facebook' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {importing !== 'facebook' && <Facebook className="mr-2 h-4 w-4" />}
                Facebook
              </Button>
              
              <Button
                onClick={() => handleSocialImport('instagram')}
                disabled={!!importing}
                variant="outline"
                className="w-full opacity-50"
              >
                <Instagram className="mr-2 h-4 w-4" />
                Instagram
              </Button>
              
              <Button
                onClick={() => handleSocialImport('twitter')}
                disabled={!!importing}
                variant="outline"
                className="w-full opacity-50"
              >
                <Twitter className="mr-2 h-4 w-4" />
                Twitter
              </Button>
              
              <Button
                onClick={() => handleSocialImport('linkedin')}
                disabled={!!importing}
                variant="outline"
                className="w-full"
              >
                {importing === 'linkedin' && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {importing !== 'linkedin' && <Linkedin className="mr-2 h-4 w-4" />}
                LinkedIn
              </Button>
            </div>
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p>✓ Google: Importer Gmail-kontakter</p>
              <p>✓ Facebook & LinkedIn: Finn venner (krever konfigurasjon)</p>
              <p>✗ Instagram & Twitter: Begrenset API-tilgang</p>
              <p className="font-semibold mt-2">Vi lagrer ALDRI rå kontaktdata, kun hashede verdier for matching</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Personvern</CardTitle>
            <CardDescription>
              Administrer dine importerte data
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              variant="outline"
              onClick={handleExport}
              disabled={exporting}
              className="w-full"
            >
              {exporting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Eksporterer...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Eksporter mine data
                </>
              )}
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="destructive"
                  disabled={deleting}
                  className="w-full"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Slett alle kontaktdata
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Er du sikker?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Dette sletter alle importerte kontakter og vennematching permanent.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Avbryt</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDelete}>
                    Slett
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>
      </div>
    </>
  );
};
