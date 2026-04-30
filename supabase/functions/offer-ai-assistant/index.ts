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

    const prompt = `Du er en superhyggelig og kul AI-assistent som hjelper barn med lekebytter!

Situasjonen:
- ${userName} tilbyr leker verdt ${offeredValue} coins
- De ønsker leker verdt ${requestedValue} coins
- Forskjell: ${valueDiff} coins (${percentDiff}%)

Gi EN KORT, VELDIG KUL melding (max 2 setninger) som hilser på ${userName}, gir en morsom vurdering og bruker emojis. Vær positiv!`;

    const { content } = await chatCompletion({
      messages: [
        { role: 'system', content: 'Du er en entusiastisk og positiv AI-assistent for barn.' },
        { role: 'user', content: prompt },
      ],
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
