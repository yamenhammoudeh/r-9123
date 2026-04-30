// Helper to load prompt templates from the database with safe fallbacks.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

export interface PromptTemplate {
  template_key: string;
  system_prompt: string | null;
  user_prompt: string;
  temperature: number | null;
  max_tokens: number | null;
  json_mode: boolean;
}

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function render(template: string, vars: Record<string, unknown> = {}): string {
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, key) => {
    const v = vars[key];
    return v === undefined || v === null ? "" : String(v);
  });
}

export async function getPromptTemplate(
  key: string,
  fallback: Omit<PromptTemplate, "template_key">,
): Promise<PromptTemplate> {
  try {
    if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("missing creds");
    const sb = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data } = await sb
      .from("ai_prompt_templates")
      .select("template_key, system_prompt, user_prompt, temperature, max_tokens, json_mode, is_active")
      .eq("template_key", key)
      .eq("is_active", true)
      .maybeSingle();
    if (data) {
      return {
        template_key: data.template_key,
        system_prompt: data.system_prompt,
        user_prompt: data.user_prompt,
        temperature: data.temperature,
        max_tokens: data.max_tokens,
        json_mode: data.json_mode,
      };
    }
  } catch (e) {
    console.warn(`[promptTemplates] fallback for ${key}:`, e);
  }
  return { template_key: key, ...fallback };
}

export function renderPrompt(template: string, vars: Record<string, unknown> = {}): string {
  return render(template, vars);
}
