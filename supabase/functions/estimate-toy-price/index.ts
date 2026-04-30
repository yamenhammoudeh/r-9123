import "https://deno.land/x/xhr@0.1.0/mod.ts";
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
    const { imageData, title, description, condition, category } = await req.json();

    const prompt = `Du er en ekspert på lekevurdering for bruktmarkedet i Norge. 

Analyser denne leken og gi et realistisk prisestimat i NOK basert på:
- Bildet av leken
- Tittel: ${title || 'Ikke oppgitt'}
- Beskrivelse: ${description || 'Ikke oppgitt'}
- Tilstand: ${condition || 'Ikke oppgitt'}
- Kategori: ${category || 'Ikke oppgitt'}

Juster prisen basert på tilstand:
- "som ny": 60% av nypris
- "veldig god": 50% av nypris
- "god": 40% av nypris
- "ok": 30% av nypris
- "defekt": 10% av nypris

Svar i JSON-format (INGENTING ANNET):
{ "price": <tall i NOK>, "report": "<2-3 setninger om hvorfor>" }`;

    const { content } = await chatCompletion({
      jsonMode: true,
      temperature: 0.3,
      maxTokens: 500,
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

    let jsonStr = content.trim();
    if (jsonStr.startsWith('```json')) jsonStr = jsonStr.slice(7);
    if (jsonStr.startsWith('```')) jsonStr = jsonStr.slice(3);
    if (jsonStr.endsWith('```')) jsonStr = jsonStr.slice(0, -3);
    jsonStr = jsonStr.trim();
    const result = JSON.parse(jsonStr);

    if (typeof result.price !== 'number' || !result.report) {
      throw new Error('Invalid AI response format');
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in estimate-toy-price:', error);
    const status = error instanceof AIError ? error.status : 500;
    return new Response(JSON.stringify({
      error: error instanceof Error ? error.message : 'Failed to estimate price',
    }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
