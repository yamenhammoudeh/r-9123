// Natural read-aloud voice, free and self-hosted: Piper TTS (Norwegian) on our own server.
// POST {"text": "..."} -> audio/wav. Nothing leaves the server.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const TTS_URL = Deno.env.get('TTS_URL') || 'http://lekebytte-tts:5000';
const VOICES = ['no_NO-talesyntese-medium', 'no_NO-nvcc-medium'];

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Bruk POST' }, 405);
  try {
    const { text, voice, speaker_id } = await req.json();
    const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
    if (!clean) return json({ error: 'Tekst mangler' }, 400);
    const body: Record<string, unknown> = {
      text: clean,
      length_scale: 1.08, // a touch slower for children
      sentence_silence: 0.25,
    };
    if (VOICES.includes(voice)) body.voice = voice;
    if (Number.isInteger(speaker_id)) body.speaker_id = speaker_id;
    const resp = await fetch(`${TTS_URL}/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!resp.ok || !resp.body) {
      console.error('tts error', resp.status, (await resp.text()).slice(0, 200));
      return json({ error: `Stemmen feilet (${resp.status})` }, 502);
    }
    return new Response(resp.body, {
      headers: { ...corsHeaders, 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=86400' },
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Ukjent feil';
    console.error('speak error:', msg);
    return json({ error: msg }, /connect|dns|refused|lookup/i.test(msg) ? 503 : 500);
  }
});
