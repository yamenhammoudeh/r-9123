// Toy description from a photo.
// Fast path: Google Gemini (free tier, ~2-3 s) when a key is configured – either the
// GEMINI_API_KEY env var or a git-ignored file "gemini.key" next to this function.
// Fallback: the local Ollama vision model on our own server (free, but ~1 min on CPU).
// The answer is streamed as NDJSON lines in Ollama's shape ({message:{content}}), so the
// app handles both the same way.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { encode } from "https://deno.land/std@0.168.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const OLLAMA_URL = Deno.env.get('OLLAMA_URL') || 'http://lekebytte-ollama:11434';
const MODEL = Deno.env.get('OLLAMA_MODEL') || 'gemma3:4b';
const GEMINI_MODELS = (Deno.env.get('GEMINI_MODEL') || 'gemini-flash-latest,gemini-2.5-flash,gemini-flash-lite-latest').split(',');
const MAX_BYTES = 2 * 1024 * 1024;

const CATEGORIES = ['Leker', 'Kort', 'Brettspill', 'Puslespill', 'Bøker', 'Dukker', 'Biler', 'Videospill', 'Sport', 'Musikk', 'Elektronikk', 'Klær'];

const PROMPT = `Du ser et bilde av en leke som et barn vil bytte bort.
Svar KUN med JSON på norsk bokmål, slik:
{"title": "...", "description": "...", "category": "..."}
- title: kort navn på leken, maks 40 tegn.
- description: 2–3 korte, vennlige setninger om leken (farger, materiale, hva man kan leke med den). Enkle ord som et barn forstår.
- category: én av ${CATEGORIES.join(', ')}.
Ikke finn på merkenavn eller detaljer du ikke ser på bildet.`;

const NL = String.fromCharCode(10);
const enc = new TextEncoder();

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

let geminiKey: string | null | undefined;
async function getGeminiKey() {
  if (geminiKey !== undefined) return geminiKey;
  geminiKey = Deno.env.get('GEMINI_API_KEY') || null;
  if (!geminiKey) {
    try {
      geminiKey = (await Deno.readTextFile(new URL('./gemini.key', import.meta.url))).trim() || null;
    } catch {
      geminiKey = null;
    }
  }
  return geminiKey;
}

/** Ask Gemini; returns the JSON text, or null if it is not available. */
async function askGemini(b64: string): Promise<string | null> {
  const key = await getGeminiKey();
  if (!key) return null;
  for (const model of GEMINI_MODELS) {
    try {
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.trim()}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ parts: [{ text: PROMPT }, { inline_data: { mime_type: 'image/jpeg', data: b64 } }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 400, responseMimeType: 'application/json' },
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (!resp.ok) {
        console.error('gemini', model, resp.status, (await resp.text()).slice(0, 200));
        continue;
      }
      const data = await resp.json();
      const text = (data?.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || '').join('');
      if (text.includes('{')) return text;
    } catch (e) {
      console.error('gemini', model, e instanceof Error ? e.message : e);
    }
  }
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Bruk POST' }, 405);
  try {
    if (!(req.headers.get('content-type') || '').startsWith('image/')) return json({ error: 'Send bildet som image/jpeg' }, 400);
    const bytes = new Uint8Array(await req.arrayBuffer());
    if (!bytes.length) return json({ error: 'Bilde mangler' }, 400);
    if (bytes.length > MAX_BYTES) return json({ error: 'Bildet er for stort' }, 413);
    const b64 = encode(bytes);

    // Fast path first.
    const fast = await askGemini(b64);
    if (fast) {
      return new Response(JSON.stringify({ message: { content: fast }, done: true, source: 'gemini' }) + NL, {
        headers: { ...corsHeaders, 'Content-Type': 'application/x-ndjson', 'Cache-Control': 'no-store' },
      });
    }

    const body = JSON.stringify({
      model: MODEL,
      stream: true,
      format: 'json',
      keep_alive: '30m',
      options: { temperature: 0.3, num_predict: 200 },
      messages: [{ role: 'user', content: PROMPT, images: [b64] }],
    });

    // Answer at once and send a small heartbeat line every 5 s until the model starts writing,
    // so the gateway never cuts slow CPU inference.
    const stream = new ReadableStream({
      async start(controller) {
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
