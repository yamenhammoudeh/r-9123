import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Upload, X, Image as ImageIcon } from 'lucide-react';

const WelcomePageSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [title, setTitle] = useState('Velkommen!');
  const [subtitle, setSubtitle] = useState('Ønskelister gjort enkelt');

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

      if (settings.hero_image?.url) setImageUrl(settings.hero_image.url);
      if (settings.title?.text) setTitle(settings.title.text);
      if (settings.subtitle?.text) setSubtitle(settings.subtitle.text);

      return settings;
    },
  });

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const updates = [
        {
          category: 'welcome_page',
          setting_key: 'hero_image',
          setting_value: { url: imageUrl, alt: 'Velkommen' },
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
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast({
        variant: 'destructive',
        title: 'Filen er for stor',
        description: 'Bildet må være mindre enn 5MB.',
      });
      return;
    }

    setUploading(true);

    try {
      // Delete old image if exists
      if (imageUrl) {
        const oldPath = imageUrl.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('onboarding-images').remove([oldPath]);
        }
      }

      // Upload new image
      const fileExt = file.name.split('.').pop();
      const fileName = `welcome-hero-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('onboarding-images')
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('onboarding-images')
        .getPublicUrl(fileName);

      setImageUrl(publicUrl);

      toast({
        title: 'Lastet opp!',
        description: 'Bildet er lastet opp. Husk å lagre endringene.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Opplastingsfeil',
        description: error.message,
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!imageUrl) return;

    try {
      const path = imageUrl.split('/').pop();
      if (path) {
        await supabase.storage.from('onboarding-images').remove([path]);
      }
      setImageUrl('');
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Hero-bilde</CardTitle>
          <CardDescription>
            Last opp et bilde som vises på velkomstsiden (maks 5MB)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {imageUrl ? (
            <div className="space-y-4">
              <div className="relative w-full max-w-sm aspect-[4/3] rounded-lg overflow-hidden border">
                <img
                  src={imageUrl}
                  alt="Hero bilde"
                  className="w-full h-full object-cover"
                />
              </div>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleRemoveImage}
              >
                <X className="w-4 h-4 mr-2" />
                Fjern bilde
              </Button>
            </div>
          ) : (
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <ImageIcon className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">
                Ingen bilde lastet opp ennå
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
          )}

          {imageUrl && (
            <div>
              <Label htmlFor="replace-image" className="cursor-pointer">
                <div className="inline-flex items-center justify-center rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-10 px-4 py-2">
                  <Upload className="w-4 h-4 mr-2" />
                  Bytt bilde
                </div>
              </Label>
              <Input
                id="replace-image"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleImageUpload}
                disabled={uploading}
              />
            </div>
          )}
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
