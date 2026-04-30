import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { chatCompletion, AIError } from "../_shared/aiProvider.ts";
import { getPromptTemplate, renderPrompt } from "../_shared/promptTemplates.ts";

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
      return new Response(JSON.stringify({ error: 'Bilde mangler' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const prompt = `Analyser dette bildet av en leke og gi meg:

1. En kort, engasjerende tittel på norsk (maks 50 tegn) - UTEN anførselstegn
2. En detaljert beskrivelse på norsk (100-200 ord) som inkluderer:
   - Type leke (f.eks. LEGO, dukke, bilbane, actionfigur, etc.)
   - Merke/produsent hvis synlig
   - Farger og viktige designelementer
   - Antatt aldersgruppe
   - Synlige detaljer om tilstand
3. Velg den beste kategorien fra denne listen:
   - leker, kort, brettspill, puslespill, bøker, dukker, biler
4. Estimer markedsprisen NY i norske kroner

Svar kun med gyldig JSON:
{ "title": "...", "description": "...", "category": "...", "estimatedNewPrice": 299 }`;

    console.log('Analyserer bilde via valgt AI-leverandør...');

    const { content } = await chatCompletion({
      jsonMode: true,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: imageData } },
          ],
        },
      ],
    });

    let result: any;
    try {
      result = JSON.parse(content);
    } catch {
      const m = content.match(/\{[\s\S]*\}/);
      if (!m) throw new Error('Kunne ikke parse JSON fra AI');
      const cleaned = m[0]
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\n/g, ' ');
      result = JSON.parse(cleaned);
    }

    if (!result.title || !result.description || !result.category) {
      throw new Error('AI-responsen mangler påkrevde felt');
    }
    const validCategories = ['leker', 'kort', 'brettspill', 'puslespill', 'bøker', 'dukker', 'biler'];
    if (!validCategories.includes(result.category)) result.category = 'leker';

    return new Response(JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    console.error('Feil i analyze-toy-image:', error);
    const status = error instanceof AIError ? error.status : 500;
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Ukjent feil oppstod',
      details: 'Kunne ikke analysere bildet med AI',
    }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
