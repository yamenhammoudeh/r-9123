import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Upload, X, Image as ImageIcon, GripVertical, ChevronLeft, ChevronRight } from 'lucide-react';

const WelcomePageSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [title, setTitle] = useState('Velkommen!');
  const [subtitle, setSubtitle] = useState('Ønskelister gjort enkelt');
  const [primaryButtonText, setPrimaryButtonText] = useState('Fortsett med Vipps');
  const [smsButtonText, setSmsButtonText] = useState('Bruk SMS');
  const [emailButtonText, setEmailButtonText] = useState('Bruk e-post');
  const [termsText, setTermsText] = useState('Ved å fortsette godtar du våre');
  const [termsLinkText, setTermsLinkText] = useState('vilkår');
  const [privacyLinkText, setPrivacyLinkText] = useState('personvernerklæring');

  // Fetch existing settings
  const { isLoading } = useQuery({
    queryKey: ['welcome-page-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings')
        .select('*')
        .eq('category', 'welcome_page');

      if (error) throw error;

      const settings: Record<string, any> = {};
      data?.forEach((setting) => {
        settings[setting.setting_key] = setting.setting_value;
      });

      if (settings.images?.urls) setImageUrls(settings.images.urls);
      if (settings.title?.text) setTitle(settings.title.text);
      if (settings.subtitle?.text) setSubtitle(settings.subtitle.text);
      if (settings.primary_button_text?.text) setPrimaryButtonText(settings.primary_button_text.text);
      if (settings.sms_button_text?.text) setSmsButtonText(settings.sms_button_text.text);
      if (settings.email_button_text?.text) setEmailButtonText(settings.email_button_text.text);
      if (settings.terms_text?.text) setTermsText(settings.terms_text.text);
      if (settings.terms_link_text?.text) setTermsLinkText(settings.terms_link_text.text);
      if (settings.privacy_link_text?.text) setPrivacyLinkText(settings.privacy_link_text.text);

      return settings;
    },
  });

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const updates = [
        {
          category: 'welcome_page',
          setting_key: 'images',
          setting_value: { urls: imageUrls },
        },
        {
          category: 'welcome_page',
          setting_key: 'title',
          setting_value: { text: title },
        },
        {
          category: 'welcome_page',
          setting_key: 'subtitle',
          setting_value: { text: subtitle },
        },
        {
          category: 'welcome_page',
          setting_key: 'primary_button_text',
          setting_value: { text: primaryButtonText },
        },
        {
          category: 'welcome_page',
          setting_key: 'sms_button_text',
          setting_value: { text: smsButtonText },
        },
        {
          category: 'welcome_page',
          setting_key: 'email_button_text',
          setting_value: { text: emailButtonText },
        },
        {
          category: 'welcome_page',
          setting_key: 'terms_text',
          setting_value: { text: termsText },
        },
        {
          category: 'welcome_page',
          setting_key: 'terms_link_text',
          setting_value: { text: termsLinkText },
        },
        {
          category: 'welcome_page',
          setting_key: 'privacy_link_text',
          setting_value: { text: privacyLinkText },
        },
      ];

      for (const update of updates) {
        const { error } = await supabase
          .from('admin_settings')
          .upsert(update, { onConflict: 'category,setting_key' });

        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['welcome-page-settings'] });
      toast({
        title: 'Lagret!',
        description: 'Innstillingene for velkomstsiden er oppdatert.',
      });
    },
    onError: (error) => {
      toast({
        variant: 'destructive',
        title: 'Feil',
        description: `Kunne ikke lagre: ${error.message}`,
      });
    },
  });

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast({
        variant: 'destructive',
        title: 'Ugyldig fil',
        description: 'Vennligst last opp et bilde.',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: 'Filen er for stor',
        description: 'Bildet må være mindre enn 5MB.',
      });
      e.target.value = '';
      return;
    }

    setUploading(true);

    try {
      // Upload new image
      const fileExt = file.name.split('.').pop();
      const fileName = `welcome-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('onboarding-images')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('onboarding-images')
        .getPublicUrl(fileName);

      setImageUrls(prevUrls => [...prevUrls, publicUrl]);

      toast({
        title: 'Lastet opp!',
        description: 'Bildet er lastet opp. Husk å lagre endringene.',
      });
      
      // Reset input so same file can be uploaded again
      e.target.value = '';
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Opplastingsfeil',
        description: error.message,
      });
      e.target.value = '';
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async (index: number) => {
    const imageUrl = imageUrls[index];
    if (!imageUrl) return;

    try {
      const path = imageUrl.split('/').pop();
      if (path) {
        await supabase.storage.from('onboarding-images').remove([path]);
      }
      setImageUrls(imageUrls.filter((_, i) => i !== index));
      toast({
        title: 'Fjernet',
        description: 'Bildet er fjernet. Husk å lagre endringene.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Feil',
        description: error.message,
      });
    }
  };

  const handleMoveImage = (index: number, direction: 'left' | 'right') => {
    const newIndex = direction === 'left' ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= imageUrls.length) return;

    const newUrls = [...imageUrls];
    [newUrls[index], newUrls[newIndex]] = [newUrls[newIndex], newUrls[index]];
    setImageUrls(newUrls);
    
    toast({
      title: 'Flyttet',
      description: 'Bilderekkefølgen er endret. Husk å lagre endringene.',
    });
  };

  if (isLoading) {
    return <div>Laster...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Velkomstside</h1>
        <p className="text-muted-foreground mt-2">
          Tilpass velkomstsiden med dine egne bilder og tekster.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tekster</CardTitle>
          <CardDescription>Rediger tittel og undertekst</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Tittel</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Velkommen!"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subtitle">Undertekst</Label>
            <Input
              id="subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Ønskelister gjort enkelt"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="primaryButton">Primærknapp-tekst (Vipps)</Label>
            <Input
              id="primaryButton"
              value={primaryButtonText}
              onChange={(e) => setPrimaryButtonText(e.target.value)}
              placeholder="Fortsett med Vipps"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="smsButton">SMS-knapp-tekst</Label>
            <Input
              id="smsButton"
              value={smsButtonText}
              onChange={(e) => setSmsButtonText(e.target.value)}
              placeholder="Bruk SMS"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="emailButton">E-post-knapp-tekst</Label>
            <Input
              id="emailButton"
              value={emailButtonText}
              onChange={(e) => setEmailButtonText(e.target.value)}
              placeholder="Bruk e-post"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="termsText">Vilkår-tekst</Label>
            <Input
              id="termsText"
              value={termsText}
              onChange={(e) => setTermsText(e.target.value)}
              placeholder="Ved å fortsette godtar du våre"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="termsLink">Vilkår-lenketekst</Label>
            <Input
              id="termsLink"
              value={termsLinkText}
              onChange={(e) => setTermsLinkText(e.target.value)}
              placeholder="vilkår"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="privacyLink">Personvern-lenketekst</Label>
            <Input
              id="privacyLink"
              value={privacyLinkText}
              onChange={(e) => setPrivacyLinkText(e.target.value)}
              placeholder="personvernerklæring"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Karusellbilder</CardTitle>
          <CardDescription>
            Last opp flere bilder som vises i karusellen (maks 5MB per bilde)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {imageUrls.length > 0 && (
            <div className="grid grid-cols-2 gap-4">
              {imageUrls.map((url, index) => (
                <div key={index} className="space-y-2">
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden border">
                    <img
                      src={url}
                      alt={`Bilde ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 left-2 bg-background/80 backdrop-blur-sm px-2 py-1 rounded text-xs font-medium">
                      #{index + 1}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMoveImage(index, 'left')}
                      disabled={index === 0}
                      className="flex-1"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleMoveImage(index, 'right')}
                      disabled={index === imageUrls.length - 1}
                      className="flex-1"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveImage(index)}
                      className="flex-1"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-2 border-dashed rounded-lg p-8 text-center">
            <ImageIcon className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-muted-foreground mb-4">
              {imageUrls.length === 0 ? 'Ingen bilder lastet opp ennå' : 'Last opp flere bilder'}
            </p>
            <Label htmlFor="image-upload" className="cursor-pointer">
              <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2">
                <Upload className="w-4 h-4 mr-2" />
                Last opp bilde
              </div>
            </Label>
            <Input
              id="image-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleImageUpload}
              disabled={uploading}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button
          onClick={() => saveSettingsMutation.mutate()}
          disabled={saveSettingsMutation.isPending}
        >
          {saveSettingsMutation.isPending ? 'Lagrer...' : 'Lagre endringer'}
        </Button>
      </div>
    </div>
  );
};

export default WelcomePageSettings;
