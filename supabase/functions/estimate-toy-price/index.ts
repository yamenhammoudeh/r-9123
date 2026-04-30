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

    const tpl = await getPromptTemplate('estimate_toy_price', {
      system_prompt: null,
      user_prompt: `Du er ekspert på lekevurdering. Tittel: {{title}}, Beskrivelse: {{description}}, Tilstand: {{condition}}, Kategori: {{category}}.\nSvar JSON: { "price": <NOK>, "report": "<2-3 setninger>" }`,
      temperature: 0.3,
      max_tokens: 500,
      json_mode: true,
    });
    const prompt = renderPrompt(tpl.user_prompt, {
      title: title || 'Ikke oppgitt',
      description: description || 'Ikke oppgitt',
      condition: condition || 'Ikke oppgitt',
      category: category || 'Ikke oppgitt',
    });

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
      temperature: tpl.temperature ?? 0.3,
      maxTokens: tpl.max_tokens ?? 500,
      messages,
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
