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

    const tpl = await getPromptTemplate('analyze_toy_image', {
      system_prompt: null,
      user_prompt: `Analyser dette bildet av en leke og gi meg:\n\n1. En kort, engasjerende tittel på norsk (maks 50 tegn)\n2. En detaljert beskrivelse på norsk (100-200 ord)\n3. Velg den beste kategorien fra listen: leker, kort, brettspill, puslespill, bøker, dukker, biler\n4. Estimer markedsprisen NY i norske kroner\n\nSvar kun med gyldig JSON:\n{ "title": "...", "description": "...", "category": "...", "estimatedNewPrice": 299 }`,
      temperature: null,
      max_tokens: null,
      json_mode: true,
    });
    const prompt = renderPrompt(tpl.user_prompt, {});

    console.log('Analyserer bilde via valgt AI-leverandør...');

    const messages: any[] = [];
    if (tpl.system_prompt) messages.push({ role: 'system', content: tpl.system_prompt });
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: imageData } },
      ],
    });

    const { content } = await chatCompletion({
      jsonMode: tpl.json_mode,
      temperature: tpl.temperature ?? undefined,
      maxTokens: tpl.max_tokens ?? undefined,
      messages,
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
