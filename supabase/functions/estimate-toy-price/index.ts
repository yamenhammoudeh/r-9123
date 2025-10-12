import "https://deno.land/x/xhr@0.1.0/mod.ts";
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
    const { imageData, title, description, condition, category } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    console.log('Estimating price for toy:', { title, condition, category });

    // Create a detailed prompt for price estimation
    const prompt = `Du er en ekspert på lekevurdering for bruktmarkedet i Norge. 

Analyser denne leken og gi et realistisk prisestimat i NOK basert på:
- Bildet av leken
- Tittel: ${title || 'Ikke oppgitt'}
- Beskrivelse: ${description || 'Ikke oppgitt'}
- Tilstand: ${condition || 'Ikke oppgitt'}
- Kategori: ${category || 'Ikke oppgitt'}

Sjekk gjerne nettbaserte markedsplasser som Finn.no for lignende brukte leker.

Juster prisen basert på tilstand:
- "som ny": 60% av nypris
- "veldig god": 50% av nypris
- "god": 40% av nypris
- "ok": 30% av nypris
- "defekt": 10% av nypris

Gi svaret i følgende JSON-format (INGENTING ANNET):
{
  "price": <tall i NOK>,
  "report": "<En kort, barnevennlig forklaring på 2-3 setninger om hvorfor denne prisen ble valgt, basert på markedspris og tilstand>"
}

Eksempel på rapport: "Denne LEGO-settet koster ca 500 kr nytt på butikken. Siden tilstanden er god og alle delene er med, er 200 kr en rettferdig pris for brukt. 🎯"`;

    // Call Lovable AI with vision
    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              { type: 'image_url', image_url: { url: imageData } }
            ]
          }
        ],
        temperature: 0.3,
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Lovable AI error:', response.status, errorText);
      throw new Error(`AI API error: ${response.status}`);
    }

    const data = await response.json();
    const aiResponse = data.choices?.[0]?.message?.content;

    if (!aiResponse) {
      throw new Error('No response from AI');
    }

    console.log('AI response:', aiResponse);

    // Extract JSON from response (handle markdown code blocks)
    let jsonStr = aiResponse.trim();
    if (jsonStr.startsWith('```json')) {
      jsonStr = jsonStr.slice(7);
    }
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.slice(3);
    }
    if (jsonStr.endsWith('```')) {
      jsonStr = jsonStr.slice(0, -3);
    }
    jsonStr = jsonStr.trim();

    const result = JSON.parse(jsonStr);

    // Validate result
    if (typeof result.price !== 'number' || !result.report) {
      throw new Error('Invalid AI response format');
    }

    console.log('Estimated price:', result.price, 'kr');

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error in estimate-toy-price:', error);
    return new Response(JSON.stringify({ 
      error: error.message || 'Failed to estimate price' 
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
