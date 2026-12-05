// Shared AI provider router for Lovable AI / OpenAI ChatGPT.
// Reads provider + model selection from public.admin_settings (category = 'ai').
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.7.1';

export interface AIConfig {
  textProvider: 'lovable' | 'openai';
  textModel: string;
  imageProvider: 'lovable' | 'openai';
  imageModel: string;
  openaiApiKey: string;
  openaiTextModel: string;
  openaiImageModel: string;
}

const DEFAULTS: AIConfig = {
  textProvider: 'lovable',
  textModel: 'google/gemini-2.5-flash',
  imageProvider: 'lovable',
  imageModel: 'google/gemini-2.5-flash-image-preview',
  openaiApiKey: '',
  openaiTextModel: 'gpt-4o-mini',
  openaiImageModel: 'gpt-image-1',
};

function adminClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  );
}

// "openai/gpt-5-mini" (Lovable gateway style) -> "gpt-5-mini"; strip quotes/spaces.
function cleanModel(v?: string): string {
  return (v || '').trim().replace(/^"+|"+$/g, '').replace(/^openai\//, '');
}

// GPT-5 and o-series models only accept max_completion_tokens and the default temperature.
function isReasoningModel(model: string): boolean {
  return /^(gpt-5|o\d)/.test(model);
}

export async function getAIConfig(): Promise<AIConfig> {
  const supabase = adminClient();
  const { data, error } = await supabase
    .from('admin_settings')
    .select('setting_key, setting_value')
    .eq('category', 'ai');

  if (error) {
    console.error('getAIConfig error:', error);
    return { ...DEFAULTS };
  }
  const map: Record<string, string> = {};
  (data ?? []).forEach((r: any) => {
    if (typeof r.setting_value === 'string') map[r.setting_key] = r.setting_value;
    else if (r.setting_value != null) map[r.setting_key] = String(r.setting_value);
  });

  const cfg: AIConfig = {
    textProvider: (map.ai_text_provider as any) || DEFAULTS.textProvider,
    textModel: map.ai_text_model || DEFAULTS.textModel,
    imageProvider: (map.ai_image_provider as any) || DEFAULTS.imageProvider,
    imageModel: map.ai_image_model || DEFAULTS.imageModel,
    openaiApiKey: map.openai_api_key || '',
    openaiTextModel: cleanModel(map.openai_text_model) || DEFAULTS.openaiTextModel,
    openaiImageModel: cleanModel(map.openai_image_model) || DEFAULTS.openaiImageModel,
  };
  cfg.openaiApiKey = cfg.openaiApiKey.trim();
  // If admin selected openai but didn't provide a key, fall back to lovable.
  if (cfg.textProvider === 'openai' && !cfg.openaiApiKey) cfg.textProvider = 'lovable';
  if (cfg.imageProvider === 'openai' && !cfg.openaiApiKey) cfg.imageProvider = 'lovable';
  // Self-hosted (no Lovable AI gateway key): use OpenAI whenever an OpenAI key is configured.
  if (!Deno.env.get('LOVABLE_API_KEY') && cfg.openaiApiKey) {
    cfg.textProvider = 'openai';
    cfg.imageProvider = 'openai';
  }
  return cfg;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: any; // string OR array of parts (text / image_url)
}

export interface ChatOptions {
  messages: ChatMessage[];
  jsonMode?: boolean;
  temperature?: number;
  maxTokens?: number;
  modelOverride?: string;
  configOverride?: AIConfig;
}

export interface ChatResult {
  content: string;
  raw: any;
}

function mapStatusError(status: number, body: string): { status: number; message: string } {
  if (status === 429) return { status: 429, message: 'For mange forespørsler. Prøv igjen om litt.' };
  if (status === 402) return { status: 402, message: 'AI-tjenesten krever betaling/kreditt. Kontakt administrator.' };
  if (status === 401) return { status: 401, message: 'Ugyldig API-nøkkel for AI-leverandøren.' };
  let detail = body.slice(0, 300);
  try { detail = JSON.parse(body)?.error?.message || detail; } catch { /* not json */ }
  return { status: 502, message: `AI-feil (${status}): ${detail}` };
}

export class AIError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function chatCompletion(opts: ChatOptions): Promise<ChatResult> {
  const cfg = opts.configOverride ?? (await getAIConfig());
  const useOpenAI = cfg.textProvider === 'openai';

  const url = useOpenAI
    ? 'https://api.openai.com/v1/chat/completions'
    : 'https://ai.gateway.lovable.dev/v1/chat/completions';

  const apiKey = useOpenAI ? cfg.openaiApiKey : Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) throw new AIError(500, useOpenAI ? 'OpenAI API-nøkkel mangler' : 'LOVABLE_API_KEY mangler');

  const model = opts.modelOverride || (useOpenAI ? cfg.openaiTextModel : cfg.textModel);

  const body: Record<string, any> = {
    model,
    messages: opts.messages,
  };
  if (opts.jsonMode) body.response_format = { type: 'json_object' };
  if (useOpenAI) {
    if (typeof opts.temperature === 'number' && !isReasoningModel(model)) body.temperature = opts.temperature;
    if (typeof opts.maxTokens === 'number') {
      // Reasoning models spend tokens thinking first; give them room.
      body.max_completion_tokens = isReasoningModel(model) ? Math.max(opts.maxTokens, 2000) : opts.maxTokens;
    }
  } else {
    if (typeof opts.temperature === 'number') body.temperature = opts.temperature;
    if (typeof opts.maxTokens === 'number') body.max_tokens = opts.maxTokens;
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!resp.ok) {
    const text = await resp.text();
    console.error(`[chatCompletion] ${useOpenAI ? 'OpenAI' : 'Lovable'} ${resp.status}:`, text);
    const mapped = mapStatusError(resp.status, text);
    throw new AIError(mapped.status, mapped.message);
  }

  const data = await resp.json();
  const content: string = data.choices?.[0]?.message?.content ?? '';
  return { content, raw: data };
}

export interface ImageGenOptions {
  prompt: string;
  referenceImage?: string; // data URL or http URL
  size?: string; // e.g. "1024x1024"
  background?: "transparent" | "opaque" | "auto"; // gpt-image only
  configOverride?: AIConfig;
}

export interface ImageGenResult {
  imageUrl: string; // data URL
  fallback?: boolean;
  message?: string;
}

// Convert data URL or http URL to a Blob (for OpenAI multipart edits endpoint).
async function toBlob(input: string): Promise<Blob> {
  if (input.startsWith('data:')) {
    const [meta, b64] = input.split(',');
    const mime = /data:(.*?);base64/.exec(meta)?.[1] || 'image/png';
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    return new Blob([bytes], { type: mime });
  }
  const r = await fetch(input);
  return await r.blob();
}

export async function generateImage(opts: ImageGenOptions): Promise<ImageGenResult> {
  const cfg = opts.configOverride ?? (await getAIConfig());
  const useOpenAI = cfg.imageProvider === 'openai';

  if (useOpenAI) {
    const apiKey = cfg.openaiApiKey;
    if (!apiKey) throw new AIError(500, 'OpenAI API-nøkkel mangler');
    // Editing a reference photo only works with the gpt-image models (dall-e-3 ignores the photo).
    const configured = cfg.openaiImageModel || 'gpt-image-1';
    const model = opts.referenceImage && !configured.startsWith('gpt-image') ? 'gpt-image-1' : configured;
    const size = opts.size || '1024x1024';

    let resp: Response;
    if (opts.referenceImage && model.startsWith('gpt-image')) {
      // Image edit endpoint (multipart)
      const fd = new FormData();
      fd.append('model', model);
      fd.append('prompt', opts.prompt);
      fd.append('size', size);
      if (opts.background) fd.append('background', opts.background);
      const imgBlob = await toBlob(opts.referenceImage);
      const ext = imgBlob.type.includes('png') ? 'png' : imgBlob.type.includes('webp') ? 'webp' : 'jpg';
      fd.append('image', imgBlob, `image.${ext}`);
      resp = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: fd,
      });
    } else {
      // Plain generation
      const body: Record<string, any> = { model, prompt: opts.prompt, size, n: 1 };
      if (opts.background && model.startsWith('gpt-image')) body.background = opts.background;
      // gpt-image models always return b64 and reject response_format; dall-e needs it.
      if (!model.startsWith('gpt-image')) body.response_format = 'b64_json';
      resp = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });
    }

    if (!resp.ok) {
      const text = await resp.text();
      console.error('[generateImage] OpenAI error', resp.status, text);
      const mapped = mapStatusError(resp.status, text);
      throw new AIError(mapped.status, mapped.message);
    }
    const data = await resp.json();
    const b64 = data.data?.[0]?.b64_json;
    const url = data.data?.[0]?.url;
    if (b64) return { imageUrl: `data:image/png;base64,${b64}` };
    if (url) return { imageUrl: url };
    throw new AIError(500, 'OpenAI returnerte ingen bilde');
  }

  // Lovable AI gateway (default)
  const apiKey = Deno.env.get('LOVABLE_API_KEY');
  if (!apiKey) throw new AIError(500, 'LOVABLE_API_KEY mangler');
  const model = cfg.imageModel || 'google/gemini-2.5-flash-image-preview';

  const content: any[] = [{ type: 'text', text: opts.prompt }];
  if (opts.referenceImage) {
    content.push({ type: 'image_url', image_url: { url: opts.referenceImage } });
  }

  const resp = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content }],
      modalities: ['image', 'text'],
    }),
  });

  if (!resp.ok) {
    const text = await resp.text();
    console.error('[generateImage] Lovable error', resp.status, text);
    if (resp.status === 400 && text.includes('Image generation is not available in your country')) {
      return {
        imageUrl: opts.referenceImage || '',
        fallback: true,
        message: 'AI-bildegenerering er ikke tilgjengelig i ditt område.',
      };
    }
    const mapped = mapStatusError(resp.status, text);
    throw new AIError(mapped.status, mapped.message);
  }
  const data = await resp.json();
  const url = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
  if (!url) throw new AIError(500, 'Ingen bilde i AI-respons');
  return { imageUrl: url };
}
