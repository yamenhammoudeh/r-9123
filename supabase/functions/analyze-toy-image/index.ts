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

    console.log('Analyserer bilde med AI...');

    const prompt = `Analyser dette bildet av en leke og gi meg:

1. En kort, engasjerende tittel på norsk (maks 50 tegn) - UTEN anførselstegn
2. En detaljert beskrivelse på norsk (100-200 ord) som inkluderer:
   - Type leke (f.eks. LEGO, dukke, bilbane, actionfigur, etc.)
   - Merke/produsent hvis synlig
   - Farger og viktige designelementer
   - Antatt aldersgruppe
   - Synlige detaljer om tilstand
3. Velg den beste kategorien fra denne listen:
   - leker (generelle leker som LEGO, Playmobil, actionfigurer, byggeklosser)
   - kort (samlekort som Pokémon, Yu-Gi-Oh, Magic, sportskort)
   - brettspill (Monopol, Ludo, strategispill, familiespill)
   - puslespill (alle typer puslespill)
   - bøker (barnebøker, ungdomsbøker, billedbøker)
   - dukker (dukker, dukkehus, dukketilbehør, Barbie)
   - biler (lekebiler, Hot Wheels, racerbaner, kjøretøy)
4. Estimer markedsprisen for denne leken NY i norske kroner (estimert nypris)

Vær konkret og beskrivende. Skriv som om du vil selge leken til andre barn.

VIKTIG: Ikke bruk anførselstegn (") inne i teksten. Bruk heller enkle hermetegn (') eller beskrivende ord.

Svar kun med gyldig JSON format:
{
  "title": "...",
  "description": "...",
  "category": "...",
  "estimatedNewPrice": 299
}`;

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
        response_format: { type: "json_object" }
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
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('Ingen respons fra AI');
    }

    console.log('AI respons mottatt:', content);
    
    // Parse the JSON response with better error handling
    let result;
    try {
      result = JSON.parse(content);
    } catch (parseError) {
      // If direct parsing fails, try to extract JSON from the content
      console.error('JSON parse error:', parseError);
      
      // Try to find JSON object in the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        // Clean up any problematic characters
        const cleanedJson = jsonMatch[0]
          .replace(/[\u201C\u201D]/g, '"')  // Replace smart quotes
          .replace(/[\u2018\u2019]/g, "'")  // Replace smart single quotes
          .replace(/\n/g, ' ');              // Replace newlines
        
        result = JSON.parse(cleanedJson);
      } else {
        throw new Error('Kunne ikke parse JSON fra AI-respons');
      }
    }

    // Validate the result has required fields
    if (!result.title || !result.description || !result.category) {
      throw new Error('AI-responsen mangler påkrevde felt');
    }

    // Validate category is one of the allowed values
    const validCategories = ['leker', 'kort', 'brettspill', 'puslespill', 'bøker', 'dukker', 'biler'];
    if (!validCategories.includes(result.category)) {
      console.warn(`Invalid category "${result.category}" from AI, defaulting to "leker"`);
      result.category = 'leker';
    }

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Feil i analyze-toy-image:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Ukjent feil oppstod',
        details: 'Kunne ikke analysere bildet med AI'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
