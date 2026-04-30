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
    const { offeredValue, requestedValue, userName } = await req.json();
    const valueDiff = offeredValue - requestedValue;
    const percentDiff = requestedValue > 0 ? Math.round((valueDiff / requestedValue) * 100) : 0;

    const tpl = await getPromptTemplate('offer_ai_assistant', {
      system_prompt: 'Du er en entusiastisk og positiv AI-assistent for barn.',
      user_prompt: `{{userName}} tilbyr {{offeredValue}} coins for {{requestedValue}} coins (diff {{valueDiff}}, {{percentDiff}}%). Gi EN kort, kul melding med emojis.`,
      temperature: null,
      max_tokens: null,
      json_mode: false,
    });
    const prompt = renderPrompt(tpl.user_prompt, {
      userName, offeredValue, requestedValue, valueDiff, percentDiff,
    });

    const messages: any[] = [];
    if (tpl.system_prompt) messages.push({ role: 'system', content: tpl.system_prompt });
    messages.push({ role: 'user', content: prompt });

    const { content } = await chatCompletion({
      temperature: tpl.temperature ?? undefined,
      maxTokens: tpl.max_tokens ?? undefined,
      messages,
    });

    return new Response(
      JSON.stringify({ message: content, valueDiff, percentDiff }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error) {
    console.error('Error in offer-ai-assistant:', error);
    const status = error instanceof AIError ? error.status : 500;
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Ukjent feil' }),
      { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
