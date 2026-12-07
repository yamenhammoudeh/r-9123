// Free, self-hosted background removal.
// The app POSTs the photo as raw image bytes; we pass it to the rembg container on our own
// server (no paid AI, nothing leaves the server) and stream the transparent PNG straight back.
// No base64/JSON conversion here: the edge runtime's CPU limit is tiny, streaming costs ~nothing.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Expose-Headers': 'content-type',
};

const REMBG_URL = Deno.env.get('REMBG_URL') || 'http://lekebytte-rembg:7000';
// birefnet-general-lite: clean cut-outs (no leftover background) in ~25 s on CPU. iPhones cut out on the device instead.
const MODEL = Deno.env.get('REMBG_MODEL') || 'birefnet-general-lite';
const ALLOWED_MODELS = ['birefnet-massive', 'bria-rmbg', 'birefnet-general-lite', 'birefnet-general', 'isnet-general-use', 'u2net'];
const MAX_BYTES = 12 * 1024 * 1024;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Bruk POST' }, 405);

  try {
    const type = req.headers.get('content-type') || '';
    if (!type.startsWith('image/')) return json({ error: 'Send bildet som image/jpeg eller image/png' }, 400);
    const size = Number(req.headers.get('content-length') || 0);
    if (size > MAX_BYTES) return json({ error: 'Bildet er for stort (maks 12 MB)' }, 413);

    const photo = await req.blob();
    if (!photo.size) return json({ error: 'Bilde mangler' }, 400);

    const fd = new FormData();
    fd.append('file', photo, type.includes('png') ? 'toy.png' : 'toy.jpg');
    // ?model= lets us compare models without redeploying.
    const asked = new URL(req.url).searchParams.get('model') || '';
    fd.append('model', ALLOWED_MODELS.includes(asked) ? asked : MODEL);
    // No ppm: rembg's post-processing hardens the mask and makes jagged edges; the app refines edges itself.

    const resp = await fetch(`${REMBG_URL}/api/remove`, { method: 'POST', body: fd });
    if (!resp.ok || !resp.body) {
      console.error('rembg error', resp.status, (await resp.text()).slice(0, 300));
      return json({ error: `Bakgrunnsfjerning feilet (${resp.status})` }, 502);
    }
    // Stream the PNG through untouched.
    return new Response(resp.body, {
      // octet-stream so supabase-js hands the app a Blob (it reads image/* as text).
      headers: { ...corsHeaders, 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('remove-background error:', error);
    const msg = error instanceof Error ? error.message : 'Ukjent feil';
    const unreachable = /connect|dns|refused|lookup/i.test(msg);
    return json({ error: unreachable ? 'Bakgrunnsfjerneren på serveren svarer ikke' : msg }, unreachable ? 503 : 500);
  }
});
