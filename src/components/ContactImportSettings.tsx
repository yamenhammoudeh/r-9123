import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Upload, Download, Trash2, Loader2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import ConsentDialog from "@/components/ConsentDialog";

export const ContactImportSettings = () => {
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [consentOpen, setConsentOpen] = useState(false);

  const handleGoogleImport = async () => {
    // Show consent dialog first
    setConsentOpen(true);
  };

  const handleConsentGranted = async () => {
    setImporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get Google Client ID from admin settings
      const { data: settings } = await supabase
        .from('admin_settings')
        .select('setting_value')
        .eq('setting_key', 'google_client_id')
        .single();

      const clientId = settings?.setting_value || '';

      // Open Google OAuth popup
      const width = 500;
      const height = 600;
      const left = window.screenX + (window.outerWidth - width) / 2;
      const top = window.screenY + (window.outerHeight - height) / 2;
      
      const popup = window.open(
        `https://accounts.google.com/o/oauth2/v2/auth?` +
        `client_id=${clientId}` +
        `&redirect_uri=${encodeURIComponent(window.location.origin + '/auth/google/callback')}` +
        `&response_type=token` +
        `&scope=${encodeURIComponent('https://www.googleapis.com/auth/contacts.readonly')}`,
        'Google Sign In',
        `width=${width},height=${height},left=${left},top=${top}`
      );

      // Listen for OAuth callback
      const handleMessage = async (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'google-oauth-success') {
          window.removeEventListener('message', handleMessage);
          popup?.close();
          
          const { data, error } = await supabase.functions.invoke('import-contacts', {
            body: { 
              access_token: event.data.accessToken,
              provider: 'google' 
            }
          });

          if (error) throw error;

          toast.success(`Importert ${data.total_fetched} kontakter, fant ${data.total_matched} venner!`);
        } else if (event.data.type === 'google-oauth-error') {
          window.removeEventListener('message', handleMessage);
          throw new Error(event.data.error);
        }
      };

      window.addEventListener('message', handleMessage);

    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setImporting(false);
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
            <CardTitle>Importer kontakter</CardTitle>
            <CardDescription>
              Finn venner på Lekebytte ved å importere kontaktene dine
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button
              onClick={handleGoogleImport}
              disabled={importing}
              className="w-full"
            >
              {importing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Importerer...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Importer fra Google
                </>
              )}
            </Button>
            
            <p className="text-sm text-muted-foreground">
              Vi hasher kontaktene dine for å finne matches uten å lagre personlig informasjon.
            </p>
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
