import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Brain, Save, Zap, Loader2 } from 'lucide-react';

const OPENAI_TEXT_MODELS = ["gpt-5", "gpt-5-mini", "gpt-4.1", "gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"];
const OPENAI_IMAGE_MODELS = ["gpt-image-1", "dall-e-3", "dall-e-2"];
// Saved value may be missing, quoted or gateway-style ("openai/gpt-5-mini"); map it to a listed option.
const pickModel = (v: unknown, list: string[], fallback: string) => {
  const s = String(v ?? "").trim().replace(/^"+|"+$/g, "").replace(/^openai\//, "");
  return list.includes(s) ? s : fallback;
};

const AISettings = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [testingText, setTestingText] = useState(false);
  const [testingImage, setTestingImage] = useState(false);
  const [settings, setSettings] = useState({
    text_provider: 'lovable',
    text_model: 'google/gemini-2.5-flash',
    image_provider: 'lovable',
    image_model: 'google/gemini-2.5-flash-image-preview',
    openai_api_key: '',
    openai_text_model: 'gpt-4o-mini',
    openai_image_model: 'gpt-image-1',
    deepseek_api_key: '',
    deepseek_endpoint: '',
    custom_endpoint: '',
    custom_api_key: '',
    image_enhancement_prompt: '',
    sms_provider: 'twilio',
    twilio_account_sid: '',
    twilio_auth_token: '',
    twilio_phone_number: '',
    vonage_api_key: '',
    vonage_api_secret: '',
    vonage_from_number: '',
    messagebird_api_key: '',
    messagebird_originator: '',
  });

  const { isLoading } = useQuery({
    queryKey: ['ai-settings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_settings' as any)
        .select('*')
        .eq('category', 'ai');

      if (error) throw error;

      const settingsMap: any = {};
      data?.forEach((item: any) => {
        settingsMap[item.setting_key] = item.setting_value;
      });

      setSettings({
        text_provider: settingsMap.ai_text_provider || 'lovable',
        text_model: settingsMap.ai_text_model || 'google/gemini-2.5-flash',
        image_provider: settingsMap.ai_image_provider || 'lovable',
        image_model: settingsMap.ai_image_model || 'google/gemini-2.5-flash-image-preview',
        openai_api_key: settingsMap.openai_api_key || '',
        openai_text_model: pickModel(settingsMap.openai_text_model, OPENAI_TEXT_MODELS, 'gpt-4o-mini'),
        openai_image_model: pickModel(settingsMap.openai_image_model, OPENAI_IMAGE_MODELS, 'gpt-image-1'),
        deepseek_api_key: settingsMap.deepseek_api_key || '',
        deepseek_endpoint: settingsMap.deepseek_endpoint || '',
        custom_endpoint: settingsMap.custom_endpoint || '',
        custom_api_key: settingsMap.custom_api_key || '',
        sms_provider: settingsMap.sms_provider || 'twilio',
        twilio_account_sid: settingsMap.twilio_account_sid || '',
        twilio_auth_token: settingsMap.twilio_auth_token || '',
        twilio_phone_number: settingsMap.twilio_phone_number || '',
        vonage_api_key: settingsMap.vonage_api_key || '',
        vonage_api_secret: settingsMap.vonage_api_secret || '',
        vonage_from_number: settingsMap.vonage_from_number || '',
        messagebird_api_key: settingsMap.messagebird_api_key || '',
        messagebird_originator: settingsMap.messagebird_originator || '',
        image_enhancement_prompt: settingsMap.image_enhancement_prompt || `Create a high-end studio photo in 2048x2048 pixels featuring an oversized version of the uploaded product image.

CRITICAL NON-NEGOTIABLES:
- Do not alter the product's shape, proportions, color, logo, label text, or materials in any way
- The product must remain exactly as shown in the uploaded image
- Preserve label, text, and design 100% with no distortions, blurring, or reinterpretations

SCENE COMPOSITION:
- Place the product centrally on a glossy, clean studio surface that creates a soft reflection beneath the product
- Show the product in a strong, confident, slightly 3D studio perspective
- Only one main product should be visible in each image
- Optionally add a few toys elements or product-related things (such as sparkles, toys, smilies) that are clearly linked to the product label, placed neatly beside the product for realism
- Maintain consistent scale and ratio across all products so they appear at the same relative size when displayed in a webshop grid

LIGHTING AND BACKGROUND:
- Directional light from the upper-left corner with soft shadows falling consistently to the right and downward
- White with a very subtle top-to-bottom gradient, blending into light gray near the edges, identical for all product shots
- Soft, natural, and contained fully within the frame
- Uniform look across all products, with clean edges, reflection on the surface, and consistency in product size and ratio

MOOD AND TONE:
- Luxurious, editorial, photorealistic studio style
- Sharp, clean, crisp with realistic depth and subtle reflection
- Suitable for professional webshop, food product marketing, and packaging campaigns

OUTPUT REQUIREMENTS:
- 1:1 (square format)
- 2048x2048 pixels
- High sharpness with visible depth and a clear 3D effect
- Ready for professional advertising and online store display

NEGATIVE PROMPT (AVOID):
- Do not change, redraw, or modify any text, logo, or label
- Do not alter packaging colors or tones
- No floating objects or unrealistic elements
- No distortions, bending, or warping
- No extra props unrelated to the product label
- No fake stickers, highlights, or watermarks
- No pixelation, blur, or loss of detail`,
      });

      return data;
    },
  });

  const saveSettingsMutation = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();

      const mappings: any = {
        text_provider: 'ai_text_provider',
        text_model: 'ai_text_model',
        image_provider: 'ai_image_provider',
        image_model: 'ai_image_model',
      };

      for (const [key, value] of Object.entries(settings)) {
        await supabase.from('admin_settings' as any).upsert({
          setting_key: mappings[key] || key,
          setting_value: value,
          category: 'ai',
          updated_by: user?.id,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'setting_key' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-settings'] });
      toast({ title: 'AI innstillinger lagret' });
    },
    onError: (error: any) => {
      toast({ title: 'Feil', description: error.message, variant: 'destructive' });
    },
  });

  const testProvider = async (kind: 'text' | 'image') => {
    const setLoading = kind === 'text' ? setTestingText : setTestingImage;
    setLoading(true);
    try {
      // Save first so the edge function reads the latest values
      await saveSettingsMutation.mutateAsync();
      const { data, error } = await supabase.functions.invoke('ai-test-provider', {
        body: { kind },
      });
      if (error) {
        // Show the real reason from the function instead of "non-2xx status code".
        let msg = error.message;
        try {
          const body = await (error as any).context?.json?.();
          if (body?.message) msg = body.message;
        } catch { /* body not JSON */ }
        throw new Error(msg);
      }
      if (!data?.ok) throw new Error(data?.message || 'Test feilet');
      toast({
        title: 'Tilkobling OK ✅',
        description: `${data.provider} (${data.model}) – ${data.message}`,
      });
    } catch (err: any) {
      toast({
        title: 'Tilkobling feilet',
        description: err?.message || 'Ukjent feil',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-7 w-7" />
            AI Tjenester
          </h2>
          <p className="text-muted-foreground">Konfigurer AI-leverandører og modeller</p>
        </div>
        <Button onClick={() => saveSettingsMutation.mutate()}>
          <Save className="h-4 w-4 mr-2" />
          Lagre innstillinger
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tekstgenerering</CardTitle>
          <CardDescription>Konfigurasjon for AI-tekstgenerering (beskrivelser, etc.)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Leverandør</Label>
            <Select
              value={settings.text_provider}
              onValueChange={(value) => setSettings({ ...settings, text_provider: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lovable">Lovable AI (Anbefalt)</SelectItem>
                <SelectItem value="openai">OpenAI</SelectItem>
                <SelectItem value="deepseek">DeepSeek</SelectItem>
                <SelectItem value="custom">Custom Hosted</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.text_provider === 'lovable' && (
            <div className="space-y-2">
              <Label>Modell</Label>
              <Select
                value={settings.text_model}
                onValueChange={(value) => setSettings({ ...settings, text_model: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="google/gemini-2.5-pro">Gemini 2.5 Pro (Best)</SelectItem>
                  <SelectItem value="google/gemini-2.5-flash">Gemini 2.5 Flash (Balanced)</SelectItem>
                  <SelectItem value="google/gemini-2.5-flash-lite">Gemini 2.5 Flash Lite (Fast)</SelectItem>
                  <SelectItem value="openai/gpt-5">GPT-5 (Powerful)</SelectItem>
                  <SelectItem value="openai/gpt-5-mini">GPT-5 Mini (Balanced)</SelectItem>
                  <SelectItem value="openai/gpt-5-nano">GPT-5 Nano (Fast)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {settings.text_provider === 'openai' && (
            <>
              <div className="space-y-2">
                <Label>OpenAI API Nøkkel</Label>
                <Input
                  type="password"
                  value={settings.openai_api_key}
                  onChange={(e) => setSettings({ ...settings, openai_api_key: e.target.value })}
                  placeholder="sk-..."
                />
                <p className="text-xs text-muted-foreground">
                  Nøkkelen lagres trygt server-side og brukes kun i edge-funksjoner.
                  Hent en nøkkel på{' '}
                  <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    platform.openai.com
                  </a>.
                </p>
              </div>
              <div className="space-y-2">
                <Label>Modell</Label>
                <Select
                  value={settings.openai_text_model}
                  onValueChange={(value) => setSettings({ ...settings, openai_text_model: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-5">GPT-5 (Best)</SelectItem>
                    <SelectItem value="gpt-5-mini">GPT-5 Mini</SelectItem>
                    <SelectItem value="gpt-4.1">GPT-4.1</SelectItem>
                    <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                    <SelectItem value="gpt-4o-mini">GPT-4o Mini (Fast)</SelectItem>
                    <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                    <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={testingText}
                onClick={() => testProvider('text')}
              >
                {testingText ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                Test tilkobling
              </Button>
            </>
          )}

          {settings.text_provider === 'deepseek' && (
            <>
              <div className="space-y-2">
                <Label>DeepSeek API Nøkkel</Label>
                <Input
                  type="password"
                  value={settings.deepseek_api_key}
                  onChange={(e) => setSettings({ ...settings, deepseek_api_key: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Endpoint (valgfritt for self-hosted)</Label>
                <Input
                  value={settings.deepseek_endpoint}
                  onChange={(e) => setSettings({ ...settings, deepseek_endpoint: e.target.value })}
                  placeholder="https://api.deepseek.com"
                />
              </div>
            </>
          )}

          {settings.text_provider === 'custom' && (
            <>
              <div className="space-y-2">
                <Label>Custom Endpoint URL</Label>
                <Input
                  value={settings.custom_endpoint}
                  onChange={(e) => setSettings({ ...settings, custom_endpoint: e.target.value })}
                  placeholder="https://your-api.com/v1/chat/completions"
                />
              </div>
              <div className="space-y-2">
                <Label>API Nøkkel (valgfritt)</Label>
                <Input
                  type="password"
                  value={settings.custom_api_key}
                  onChange={(e) => setSettings({ ...settings, custom_api_key: e.target.value })}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bildegenerering</CardTitle>
          <CardDescription>Konfigurasjon for AI-bildegenerering og forbedring</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Leverandør</Label>
            <Select
              value={settings.image_provider}
              onValueChange={(value) => setSettings({ ...settings, image_provider: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="lovable">Lovable AI (Anbefalt)</SelectItem>
                <SelectItem value="openai">OpenAI DALL-E</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.image_provider === 'openai' && (
            <>
              <div className="space-y-2">
                <Label>Modell</Label>
                <Select
                  value={settings.openai_image_model}
                  onValueChange={(value) => setSettings({ ...settings, openai_image_model: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="gpt-image-1">GPT Image 1 (Anbefalt)</SelectItem>
                    <SelectItem value="dall-e-3">DALL·E 3</SelectItem>
                    <SelectItem value="dall-e-2">DALL·E 2</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Bruker OpenAI-nøkkelen fra tekstgenererings-seksjonen.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={testingImage}
                onClick={() => testProvider('image')}
              >
                {testingImage ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Zap className="h-4 w-4 mr-2" />}
                Test bildegenerering
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bildeforbedring Prompt</CardTitle>
          <CardDescription>
            Rediger AI-prompten som brukes til å generere profesjonelle studio-bilder
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="imageEnhancementPrompt">Studio Bilde Prompt</Label>
            <Textarea
              id="imageEnhancementPrompt"
              value={settings.image_enhancement_prompt}
              onChange={(e) => setSettings({ ...settings, image_enhancement_prompt: e.target.value })}
              placeholder="Skriv inn prompten for bildeforbedring..."
              className="min-h-[300px] font-mono text-sm"
            />
            <p className="text-sm text-muted-foreground">
              Denne prompten brukes av AI-en til å generere profesjonelle studio-bilder av produktene.
              La feltet være tomt for å bruke standard prompten.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>SMS Tjenester</CardTitle>
          <CardDescription>Konfigurasjon for SMS-verifisering av telefonnummer</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>SMS Leverandør</Label>
            <Select
              value={settings.sms_provider}
              onValueChange={(value) => setSettings({ ...settings, sms_provider: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="twilio">Twilio</SelectItem>
                <SelectItem value="vonage">Vonage (Nexmo)</SelectItem>
                <SelectItem value="messagebird">MessageBird</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {settings.sms_provider === 'twilio' && (
            <>
              <div className="space-y-2">
                <Label>Twilio Account SID</Label>
                <Input
                  type="password"
                  value={settings.twilio_account_sid}
                  onChange={(e) => setSettings({ ...settings, twilio_account_sid: e.target.value })}
                  placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                />
              </div>
              <div className="space-y-2">
                <Label>Twilio Auth Token</Label>
                <Input
                  type="password"
                  value={settings.twilio_auth_token}
                  onChange={(e) => setSettings({ ...settings, twilio_auth_token: e.target.value })}
                  placeholder="********************************"
                />
              </div>
              <div className="space-y-2">
                <Label>Twilio Telefonnummer</Label>
                <Input
                  value={settings.twilio_phone_number}
                  onChange={(e) => setSettings({ ...settings, twilio_phone_number: e.target.value })}
                  placeholder="+1234567890"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Opprett en Twilio konto på{' '}
                <a href="https://www.twilio.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  twilio.com
                </a>
              </p>
            </>
          )}

          {settings.sms_provider === 'vonage' && (
            <>
              <div className="space-y-2">
                <Label>Vonage API Key</Label>
                <Input
                  type="password"
                  value={settings.vonage_api_key}
                  onChange={(e) => setSettings({ ...settings, vonage_api_key: e.target.value })}
                  placeholder="********************************"
                />
              </div>
              <div className="space-y-2">
                <Label>Vonage API Secret</Label>
                <Input
                  type="password"
                  value={settings.vonage_api_secret}
                  onChange={(e) => setSettings({ ...settings, vonage_api_secret: e.target.value })}
                  placeholder="********************************"
                />
              </div>
              <div className="space-y-2">
                <Label>Fra-nummer / Brand Name</Label>
                <Input
                  value={settings.vonage_from_number}
                  onChange={(e) => setSettings({ ...settings, vonage_from_number: e.target.value })}
                  placeholder="+1234567890 eller ToySwap"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Opprett en Vonage konto på{' '}
                <a href="https://www.vonage.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  vonage.com
                </a>
              </p>
            </>
          )}

          {settings.sms_provider === 'messagebird' && (
            <>
              <div className="space-y-2">
                <Label>MessageBird API Key</Label>
                <Input
                  type="password"
                  value={settings.messagebird_api_key}
                  onChange={(e) => setSettings({ ...settings, messagebird_api_key: e.target.value })}
                  placeholder="********************************"
                />
              </div>
              <div className="space-y-2">
                <Label>Avsender (Originator)</Label>
                <Input
                  value={settings.messagebird_originator}
                  onChange={(e) => setSettings({ ...settings, messagebird_originator: e.target.value })}
                  placeholder="ToySwap eller +1234567890"
                />
              </div>
              <p className="text-sm text-muted-foreground">
                Opprett en MessageBird konto på{' '}
                <a href="https://www.messagebird.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  messagebird.com
                </a>
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AISettings;
