import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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

    console.log('Forbedrer bilde med AI...');

    const prompt = `Create a high-end studio photo in 2048x2048 pixels featuring the product from the uploaded image.

CRITICAL NON-NEGOTIABLES:
- Do not alter the product's shape, proportions, color, logo, label text, or materials in any way
- The product must remain exactly as shown in the uploaded image
- Preserve all details, text, and design 100% with no distortions, blurring, or reinterpretations
- Keep the toy/product IDENTICAL to the original

SCENE COMPOSITION:
- Place the product centrally on a glossy, clean studio surface that creates a soft reflection beneath the product
- Show the product in a strong, confident, slightly 3D studio perspective
- Only one main product should be visible in the image
- Optionally add a few natural elements or product-related accessories that clearly relate to the product (for example: for a toy car add small road elements, for a doll add small accessories), placed neatly beside the product for realism
- Maintain consistent scale and ratio so the product appears professional

LIGHTING AND BACKGROUND:
- Directional light from the upper-left corner with soft shadows falling consistently to the right and downward
- White background with a very subtle top-to-bottom gradient, blending into light gray near the edges
- Soft, natural shadows contained fully within the frame
- Uniform professional studio look with clean edges, reflection on the surface

MOOD AND TONE:
- Luxurious, editorial, photorealistic studio style
- Sharp, clean, crisp with realistic depth and subtle reflection
- Suitable for professional webshop, product marketing, and advertising

OUTPUT REQUIREMENTS:
- Square format (1:1 ratio)
- High sharpness with visible depth and a clear 3D effect
- Ready for professional advertising and online store display

NEGATIVE PROMPT (AVOID):
- Do not change, redraw, or modify any text, logo, or label
- Do not alter product colors or tones
- No floating objects or unrealistic elements
- No distortions, bending, or warping
- No extra props unrelated to the product
- No fake stickers, highlights, or watermarks
- No pixelation, blur, or loss of detail`;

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
