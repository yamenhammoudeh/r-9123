// Free, self-hosted background removal.
// Sends the photo to the rembg container on our own server (no paid AI, nothing leaves the server)
// and returns a transparent PNG cut-out. The app then builds the studio photo locally.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const REMBG_URL = Deno.env.get('REMBG_URL') || 'http://lekebytte-rembg:7000';
// isnet-general-use: good edges on objects/toys and fast enough on CPU.
const MODEL = Deno.env.get('REMBG_MODEL') || 'isnet-general-use';
const MAX_BYTES = 10 * 1024 * 1024;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Bruk POST' }, 405);

  try {
    const { imageData } = await req.json();
    if (typeof imageData !== 'string' || !imageData.startsWith('data:image/')) {
      return json({ error: 'Bilde mangler' }, 400);
    }
    const [meta, b64] = imageData.split(',');
    const mime = /data:(.*?);base64/.exec(meta)?.[1] || 'image/jpeg';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    if (bytes.length > MAX_BYTES) return json({ error: 'Bildet er for stort (maks 10 MB)' }, 413);

    const fd = new FormData();
    fd.append('file', new Blob([bytes], { type: mime }), mime.includes('png') ? 'toy.png' : 'toy.jpg');
    fd.append('model', MODEL);

    const started = Date.now();
    const resp = await fetch(`${REMBG_URL}/api/remove`, { method: 'POST', body: fd });
    if (!resp.ok) {
      const text = await resp.text();
      console.error('rembg error', resp.status, text.slice(0, 300));
      return json({ error: `Bakgrunnsfjerning feilet (${resp.status})` }, 502);
    }
    const png = new Uint8Array(await resp.arrayBuffer());
    console.log(`remove-background: ${bytes.length} -> ${png.length} bytes in ${Date.now() - started} ms`);
    return json({ cutout: `data:image/png;base64,${encode(png)}` });
  } catch (error) {
    console.error('remove-background error:', error);
    const msg = error instanceof Error ? error.message : 'Ukjent feil';
    const unreachable = /connect|dns|refused|lookup/i.test(msg);
    return json({ error: unreachable ? 'Bakgrunnsfjerneren på serveren svarer ikke' : msg }, unreachable ? 503 : 500);
  }
});
