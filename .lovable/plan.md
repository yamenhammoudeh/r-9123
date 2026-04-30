## Add OpenAI (ChatGPT) Support for Images and Content

### Current state
Admin AI Settings already has UI fields for OpenAI API key, text model, and image model — but they are **not used anywhere**. All edge functions hardcode Lovable AI:
- `analyze-toy-image` — vision (image → title/description/category)
- `estimate-toy-price` — vision (image → price + report)
- `enhance-toy-image` — image generation/edit (studio shot)
- `offer-ai-assistant` — text generation

### Goal
Make the provider/model selection in Admin → AI Settings actually drive which API is called. When admin chooses "OpenAI", use the stored OpenAI API key with ChatGPT (vision + chat) and DALL·E / gpt-image-1 for image work. Default stays "Lovable AI".

---

### 1. Shared provider helper (new)
Create `supabase/functions/_shared/aiProvider.ts` with:
- `getAIConfig()` — reads `admin_settings` (category `ai`) using service-role client and returns `{ textProvider, textModel, imageProvider, imageModel, openaiApiKey, ... }`.
- `chatCompletion({ messages, jsonMode?, tools? })` — routes to either Lovable Gateway or `https://api.openai.com/v1/chat/completions` based on `textProvider`. Handles vision content (image_url parts work the same on both).
- `generateImage({ prompt, referenceImage? })` — routes to Lovable image model OR OpenAI `gpt-image-1` / `dall-e-3` (`/v1/images/generations` for create, `/v1/images/edits` for edit when reference image present).
- Uniform error mapping for 401/402/429.

Update OpenAI text model list to current options: `gpt-5`, `gpt-5-mini`, `gpt-4.1`, `gpt-4o`, `gpt-4o-mini`. Update image model list to: `gpt-image-1`, `dall-e-3`.

### 2. Refactor edge functions to use the helper
- `analyze-toy-image/index.ts` — replace direct fetch with `chatCompletion({ jsonMode: true, messages: [...with image part] })`.
- `estimate-toy-price/index.ts` — same pattern.
- `enhance-toy-image/index.ts` — replace image call with `generateImage({ prompt, referenceImage })`.
- `offer-ai-assistant/index.ts` — use `chatCompletion`.

Each function still works exactly as before when provider stays on `lovable` (default), so nothing breaks.

### 3. Admin UI updates (`src/pages/admin/AISettings.tsx`)
- Refresh OpenAI model dropdowns with the modern list above.
- Add a small "Test connection" button next to the OpenAI key that calls a new lightweight edge function `ai-test-provider` returning success/failure — so admin can confirm the key works before switching production traffic.
- Add a help note: key is stored in `admin_settings` and used server-side only.

### 4. New edge function: `ai-test-provider`
Accepts `{ provider: 'openai' | 'lovable', kind: 'text' | 'image' }`, runs a tiny call, returns `{ ok, message }`. Admin-only (verify caller has admin role).

### 5. Security
- OpenAI key continues to live in `admin_settings` row (already the pattern used for Twilio etc.). Read it only inside edge functions via service role; never expose to client.
- `ai-test-provider` checks `has_role(auth.uid(), 'admin')` before running.

---

### Files to change / add

| File | Change |
|---|---|
| `supabase/functions/_shared/aiProvider.ts` | NEW — provider router (text + image) |
| `supabase/functions/analyze-toy-image/index.ts` | Use helper |
| `supabase/functions/estimate-toy-price/index.ts` | Use helper |
| `supabase/functions/enhance-toy-image/index.ts` | Use helper |
| `supabase/functions/offer-ai-assistant/index.ts` | Use helper |
| `supabase/functions/ai-test-provider/index.ts` | NEW — admin connection test |
| `supabase/config.toml` | Register `ai-test-provider` (verify_jwt true) |
| `src/pages/admin/AISettings.tsx` | Updated model lists + "Test connection" button |

### Out of scope (can be follow-ups)
- Per-user / per-feature provider overrides
- Streaming chat UI
- Rotating / encrypting the OpenAI key in the DB (currently stored same way as other admin settings)

### Notes
- No database migrations needed — `admin_settings` already holds `openai_api_key`, `openai_text_model`, `openai_image_model`, `ai_text_provider`, `ai_image_provider`.
- Default remains Lovable AI, so existing flows are unaffected until an admin switches the provider.
