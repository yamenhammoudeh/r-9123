import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { generateImage, AIError } from "../_shared/aiProvider.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const DEFAULT_PROMPT = `Create a high-end studio photo featuring an oversized version of the uploaded product image. Keep the product's shape, color, logo and label exactly as in the reference. Place it centrally on a glossy clean studio surface with soft reflections, directional light from the upper-left and a subtle white-to-light-gray gradient background. Photorealistic, sharp, square 1:1.`;

// Kid-friendly photo tools in the add-toy wizard.
const MODE_PROMPTS: Record<string, string> = {
  remove_bg: `Cut out the toy from the photo. Remove the entire background so only the toy remains on a fully transparent background. Keep the toy exactly as it is: same shape, colours, details, logos and proportions. Do not add shadows, text or anything else.`,
  fun: `Place the exact toy from the photo on a cheerful, soft pastel background for a children's toy-swap app: warm cream base with big soft shapes in sunny yellow, sky blue and peach, gentle shadow under the toy. Keep the toy itself identical (shape, colours, details, logos). No text, no extra objects. Square 1:1, bright and friendly.`,
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageData, mode } = await req.json();
    if (!imageData) {
      return new Response(JSON.stringify({ error: 'Bilde mangler' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    );
    const { data: promptSetting } = await supabase
      .from('admin_settings')
      .select('setting_value')
      .eq('category', 'ai')
      .eq('setting_key', 'image_enhancement_prompt')
      .maybeSingle();

    const prompt = MODE_PROMPTS[mode] || (promptSetting?.setting_value as string) || DEFAULT_PROMPT;
    console.log('Forbedrer bilde via valgt AI-leverandør, modus:', mode || 'studio');

    const result = await generateImage({
      prompt,
      referenceImage: imageData,
      background: mode === 'remove_bg' ? 'transparent' : undefined,
    });

    if (result.fallback) {
      return new Response(JSON.stringify({
        enhancedImage: imageData,
        fallback: true,
        message: result.message,
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    return new Response(JSON.stringify({ enhancedImage: result.imageUrl }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Feil i enhance-toy-image:', error);
    const status = error instanceof AIError ? error.status : 500;
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Ukjent feil',
      details: 'Kunne ikke forbedre bildet med AI',
    }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
