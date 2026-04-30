import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';
import { chatCompletion, generateImage, getAIConfig, AIError } from "../_shared/aiProvider.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Auth: only admins
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ ok: false, message: 'Mangler autorisasjon' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ ok: false, message: 'Ikke innlogget' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const { data: roleRow } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();
    if (!roleRow) {
      return new Response(JSON.stringify({ ok: false, message: 'Krever admin-tilgang' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { kind = 'text' } = await req.json().catch(() => ({}));
    const cfg = await getAIConfig();

    if (kind === 'image') {
      const result = await generateImage({
        prompt: 'A small simple red apple on a white background, photorealistic.',
        configOverride: cfg,
      });
      return new Response(JSON.stringify({
        ok: true,
        provider: cfg.imageProvider,
        model: cfg.imageProvider === 'openai' ? cfg.openaiImageModel : cfg.imageModel,
        message: result.fallback ? (result.message || 'Fallback') : 'Bildegenerering OK',
      }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const { content } = await chatCompletion({
      configOverride: cfg,
      maxTokens: 30,
      messages: [
        { role: 'system', content: 'Du svarer kort.' },
        { role: 'user', content: 'Si "hei" på norsk.' },
      ],
    });
    return new Response(JSON.stringify({
      ok: true,
      provider: cfg.textProvider,
      model: cfg.textProvider === 'openai' ? cfg.openaiTextModel : cfg.textModel,
      message: content.slice(0, 200),
    }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (error) {
    const status = error instanceof AIError ? error.status : 500;
    const msg = error instanceof Error ? error.message : 'Ukjent feil';
    console.error('ai-test-provider error:', msg);
    return new Response(JSON.stringify({ ok: false, message: msg }),
      { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
