import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { imageData } = await req.json();
    
    if (!imageData) {
      return new Response(
        JSON.stringify({ error: 'Bilde mangler' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY er ikke konfigurert');
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    console.log('Henter prompt fra admin settings...');

    // Fetch custom prompt from admin_settings
    const { data: promptSetting, error: promptError } = await supabase
      .from('admin_settings')
      .select('setting_value')
      .eq('category', 'ai')
      .eq('setting_key', 'image_enhancement_prompt')
      .single();

    // Default prompt if none is configured
    const defaultPrompt = `Create a high-end studio photo in 2048x2048 pixels featuring an oversized version of the uploaded product image.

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
- No pixelation, blur, or loss of detail`;

    const prompt = promptSetting?.setting_value || defaultPrompt;
    console.log('Forbedrer bilde med AI...');

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash-image-preview',
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: prompt
              },
              {
                type: 'image_url',
                image_url: {
                  url: imageData
                }
              }
            ]
          }
        ],
        modalities: ['image', 'text']
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('AI Gateway error:', response.status, errorText);

      // Håndter region-begrensning for bildegenerering - returner original som fallback
      if (
        response.status === 400 &&
        errorText &&
        errorText.includes('Image generation is not available in your country')
      ) {
        console.log('⚠️ Region blocked - returning original image as fallback');
        return new Response(
          JSON.stringify({
            enhancedImage: imageData,
            fallback: true,
            message: 'AI-studio er ikke tilgjengelig i ditt område. Bruker originalbildet.'
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'For mange forespørsler. Prøv igjen om litt.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: 'AI-tjenesten krever betaling. Kontakt administrator.' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      throw new Error(`AI Gateway feil: ${response.status}`);
    }

    const data = await response.json();
    console.log('AI respons mottatt');
    
    // Extract the generated image from the response
    const enhancedImageUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    
    if (!enhancedImageUrl) {
      throw new Error('Ingen bilde i AI-respons');
    }

    return new Response(
      JSON.stringify({ enhancedImage: enhancedImageUrl }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Feil i enhance-toy-image:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Ukjent feil oppstod',
        details: 'Kunne ikke forbedre bildet med AI'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
