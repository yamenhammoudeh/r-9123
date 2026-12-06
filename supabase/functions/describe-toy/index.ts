// Free, self-hosted toy description.
// The app POSTs a small JPEG; we ask the local Ollama vision model on our own server
// (no paid AI API, nothing leaves the server) and stream its answer straight back,
// so slow CPU inference never hits the gateway timeout.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OLLAMA_URL = Deno.env.get('OLLAMA_URL') || 'http://lekebytte-ollama:11434';
const MODEL = Deno.env.get('OLLAMA_MODEL') || 'gemma3:4b';
const MAX_BYTES = 2 * 1024 * 1024;

const CATEGORIES = ['Leker', 'Kort', 'Brettspill', 'Puslespill', 'Bøker', 'Dukker', 'Biler', 'Videospill', 'Sport', 'Musikk', 'Elektronikk', 'Klær'];

const PROMPT = `Du ser et bilde av en leke som et barn vil bytte bort.
Svar KUN med JSON på norsk bokmål, slik:
{"title": "...", "description": "...", "category": "..."}
- title: kort navn på leken, maks 40 tegn.
- description: 2–3 korte, vennlige setninger om leken (farger, materiale, hva man kan leke med den). Enkle ord som et barn forstår.
- category: én av ${CATEGORIES.join(', ')}.
Ikke finn på merkenavn eller detaljer du ikke ser på bildet.`;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Bruk POST' }, 405);
  try {
    if (!(req.headers.get('content-type') || '').startsWith('image/')) return json({ error: 'Send bildet som image/jpeg' }, 400);
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (!bytes.length) return json({ error: 'Bilde mangler' }, 400);
    if (bytes.length > MAX_BYTES) return json({ error: 'Bildet er for stort' }, 413);

    const body = JSON.stringify({
      model: MODEL,
      stream: true,
      format: 'json',
      keep_alive: '30m',
      options: { temperature: 0.3, num_predict: 260 },
      messages: [{ role: 'user', content: PROMPT, images: [encode(bytes)] }],
    });

    // Answer at once and send a small heartbeat line every 5 s until the model starts writing,
    // so the gateway (60 s idle timeout) never cuts slow CPU inference.
    const enc = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const NL = String.fromCharCode(10);
        const beat = setInterval(() => controller.enqueue(enc.encode('{"heartbeat":true}' + NL)), 5000);
        try {
          const resp = await fetch(`${OLLAMA_URL}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
          if (!resp.ok || !resp.body) {
            const text = (await resp.text()).slice(0, 300);
            console.error('ollama error', resp.status, text);
            controller.enqueue(enc.encode(JSON.stringify({ error: `Beskrivelse feilet (${resp.status})` }) + NL));
          } else {
            const reader = resp.body.getReader();
            for (;;) {
              const { value, done } = await reader.read();
              if (done) break;
              controller.enqueue(value);
            }
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : 'Ukjent feil';
          console.error('describe-toy stream error:', msg);
          const unreachable = /connect|dns|refused|lookup/i.test(msg);
          controller.enqueue(enc.encode(JSON.stringify({ error: unreachable ? 'Beskrivelses-tjenesten på serveren svarer ikke' : msg }) + NL));
        } finally {
          clearInterval(beat);
          controller.close();
        }
      },
    });
    return new Response(stream, { headers: { ...corsHeaders, 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('describe-toy error:', error);
    const msg = error instanceof Error ? error.message : 'Ukjent feil';
    const unreachable = /connect|dns|refused|lookup/i.test(msg);
    return json({ error: unreachable ? 'Beskrivelses-tjenesten på serveren svarer ikke' : msg }, unreachable ? 503 : 500);
  }
});
