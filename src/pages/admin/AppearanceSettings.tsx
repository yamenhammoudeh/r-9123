import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Palette, Save, Upload, X, Image as ImageIcon } from 'lucide-react';

const AppearanceSettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [colors, setColors] = useState({
    primary: '#8B5CF6',
    secondary: '#EC4899',
    accent: '#10B981',
    background: '#FFFFFF',
    foreground: '#000000',
  });
  const [siteName, setSiteName] = useState('ToySwap');
  const [tagline, setTagline] = useState('Bytt, selg og gi bort leker');
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { isLoading } = useQuery({
    queryKey: ['appearance-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings' as any)
        .select('*')
        .eq('category', 'appearance');

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach((item: any) => {
        settingsMap[item.setting_key] = item.setting_value;
      });

      if (settingsMap.theme_colors) {
        setColors(settingsMap.theme_colors);
      }
      if (settingsMap.site_name) {
        setSiteName(settingsMap.site_name);
      }
      if (settingsMap.tagline) {
        setTagline(settingsMap.tagline);
      }
      if (settingsMap.logo_url) {
        setLogoUrl(settingsMap.logo_url);
      }

      return data;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();

      await supabase.from('admin_settings' as any).upsert([
        {
          setting_key: 'theme_colors',
          setting_value: colors,
          category: 'appearance',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        },
        {
          setting_key: 'site_name',
          setting_value: siteName,
          category: 'appearance',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        },
        {
          setting_key: 'tagline',
          setting_value: tagline,
          category: 'appearance',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        },
        {
          setting_key: 'logo_url',
          setting_value: logoUrl,
          category: 'appearance',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        },
      ], { onConflict: 'setting_key' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appearance-settings'] });
      toast({ title: 'Utseende lagret' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      setUploading(true);
      const file = event.target.files?.[0];
      if (!file) return;

      // Validate file type
      if (!file.type.startsWith('image/')) {
        toast({ 
          title: 'Feil', 
          description: 'Vennligst velg en bildefil', 
          variant: 'destructive' 
        });
        return;
      }

      // Validate file size (max 2MB)
      if (file.size > 2 * 1024 * 1024) {
        toast({ 
          title: 'Feil', 
          description: 'Bildet må være mindre enn 2MB', 
          variant: 'destructive' 
        });
        return;
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `logo.${fileExt}`;
      const filePath = `${fileName}`;

      // Delete old logo if exists
      if (logoUrl) {
        const oldPath = logoUrl.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('site-logo').remove([oldPath]);
        }
      }

      // Upload new logo
      const { error: uploadError } = await supabase.storage
        .from('site-logo')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('site-logo')
        .getPublicUrl(filePath);

      setLogoUrl(publicUrl);
      toast({ title: 'Logo lastet opp!' });
    } catch (error: any) {
      toast({ 
        title: 'Feil', 
        description: error.message, 
        variant: 'destructive' 
      });
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = async () => {
    try {
      if (logoUrl) {
        const oldPath = logoUrl.split('/').pop();
        if (oldPath) {
          await supabase.storage.from('site-logo').remove([oldPath]);
        }
      }
      setLogoUrl(null);
      toast({ title: 'Logo fjernet' });
    } catch (error: any) {
      toast({ 
        title: 'Feil', 
        description: error.message, 
        variant: 'destructive' 
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Utseende</h2>
          <p className="text-muted-foreground">Tilpass utseende på websiden</p>
        </div>
        <Button onClick={() => saveSettingsMutation.mutate()}>
          <Save className="h-4 w-4 mr-2" />
          Lagre endringer
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Grunnleggende informasjon</CardTitle>
          <CardDescription>Nettsideens navn og tagline</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Nettstedsnavn</Label>
            <Input
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
              placeholder="ToySwap"
            />
          </div>
          <div className="space-y-2">
            <Label>Tagline</Label>
            <Input
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Bytt, selg og gi bort leker"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            Logo
          </CardTitle>
          <CardDescription>Last opp en logo som vises på toppen av websiden</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {logoUrl ? (
            <div className="space-y-4">
              <div className="relative inline-block">
                <img 
                  src={logoUrl} 
                  alt="Site logo" 
                  className="h-20 object-contain rounded-lg border"
                />
                <Button
                  variant="destructive"
                  size="icon"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                  onClick={handleRemoveLogo}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <Button
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                Bytt logo
              </Button>
            </div>
          ) : (
            <div className="border-2 border-dashed rounded-lg p-8 text-center">
              <ImageIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm text-muted-foreground mb-4">
                Ingen logo lastet opp ennå
              </p>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? 'Laster opp...' : 'Last opp logo'}
              </Button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleLogoUpload}
          />
          <p className="text-xs text-muted-foreground">
            Anbefalt: PNG eller SVG med transparent bakgrunn, maks 2MB
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            Fargepalett
          </CardTitle>
          <CardDescription>Tilpass fargene på websiden</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Primary farge</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={colors.primary}
                  onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                  className="w-20 h-10"
                />
                <Input
                  type="text"
                  value={colors.primary}
                  onChange={(e) => setColors({ ...colors, primary: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Secondary farge</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={colors.secondary}
                  onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                  className="w-20 h-10"
                />
                <Input
                  type="text"
                  value={colors.secondary}
                  onChange={(e) => setColors({ ...colors, secondary: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Accent farge</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={colors.accent}
                  onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                  className="w-20 h-10"
                />
                <Input
                  type="text"
                  value={colors.accent}
                  onChange={(e) => setColors({ ...colors, accent: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Background farge</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={colors.background}
                  onChange={(e) => setColors({ ...colors, background: e.target.value })}
                  className="w-20 h-10"
                />
                <Input
                  type="text"
                  value={colors.background}
                  onChange={(e) => setColors({ ...colors, background: e.target.value })}
                  className="flex-1"
                />
              </div>
            </div>
          </div>
          <div className="p-4 border rounded-lg" style={{ backgroundColor: colors.background }}>
            <h3 className="font-semibold mb-2" style={{ color: colors.foreground }}>
              Forhåndsvisning
            </h3>
            <div className="flex gap-2">
              <div
                className="px-4 py-2 rounded text-white"
                style={{ backgroundColor: colors.primary }}
              >
                Primary
              </div>
              <div
                className="px-4 py-2 rounded text-white"
                style={{ backgroundColor: colors.secondary }}
              >
                Secondary
              </div>
              <div
                className="px-4 py-2 rounded text-white"
                style={{ backgroundColor: colors.accent }}
              >
                Accent
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AppearanceSettings;
