import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Palette, Save, Upload } from 'lucide-react';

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
