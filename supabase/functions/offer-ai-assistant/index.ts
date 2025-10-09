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
    const { offeredValue, requestedValue, userName } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');

    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY is not configured');
    }

    const valueDiff = offeredValue - requestedValue;
    const percentDiff = requestedValue > 0 ? Math.round((valueDiff / requestedValue) * 100) : 0;

    const prompt = `Du er en superhyggelig og kul AI-assistent som hjelper barn med lekebytter! 
    
Situasjonen:
- ${userName} tilbyr leker verdt ${offeredValue} coins
- De ønsker leker verdt ${requestedValue} coins
- Forskjell: ${valueDiff} coins (${percentDiff}%)

Gi EN KORT, VELDIG KUL melding (max 2 setninger) som:
1. Starter med å hilse på ${userName}
2. Gir en morsom vurdering av byttet
3. Bruker emojis og er superpositiv!

Eksempler på tone:
- Hvis god deal (de tilbyr mer): "Hei ${userName}! 🎉 Dette er jo en superdeal! Du tilbyr ${Math.abs(valueDiff)} coins ekstra - WOW!"
- Hvis jevnt: "Yo ${userName}! 🤝 Perfekt match - dette byttet er helt balansert!"
- Hvis de får mer: "Hei ${userName}! 💎 Du får ${Math.abs(valueDiff)} coins ekstra verdi her - score!"
- Alltid positiv, selv om verdiene ikke matcher helt: fokuser på gleden ved å prøve nye leker!

Vær kreativ, morsom og barnevennlig!`;

    const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: 'Du er en entusiastisk og positiv AI-assistent for barn.' },
          { role: 'user', content: prompt }
        ],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "For mange forespørsler, prøv igjen senere." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Betalingsfeil, kontakt support." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const aiMessage = data.choices[0].message.content;

    return new Response(
      JSON.stringify({ 
        message: aiMessage,
        valueDiff,
        percentDiff 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error in offer-ai-assistant:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
