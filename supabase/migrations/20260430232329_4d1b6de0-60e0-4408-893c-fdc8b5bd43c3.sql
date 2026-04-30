-- AI prompt templates for customizing tone and output format
CREATE TABLE IF NOT EXISTS public.ai_prompt_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key text NOT NULL UNIQUE,
  name text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'general',
  system_prompt text,
  user_prompt text NOT NULL,
  variables jsonb NOT NULL DEFAULT '[]'::jsonb,
  temperature numeric,
  max_tokens integer,
  json_mode boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);

ALTER TABLE public.ai_prompt_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active prompt templates"
  ON public.ai_prompt_templates FOR SELECT USING (is_active = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert prompt templates"
  ON public.ai_prompt_templates FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update prompt templates"
  ON public.ai_prompt_templates FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete prompt templates"
  ON public.ai_prompt_templates FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER ai_prompt_templates_updated_at
  BEFORE UPDATE ON public.ai_prompt_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seed defaults
INSERT INTO public.ai_prompt_templates (template_key, name, description, category, system_prompt, user_prompt, variables, temperature, max_tokens, json_mode) VALUES
('analyze_toy_image', 'Bildeanalyse av leke', 'Brukes ved opplasting av bilde for å foreslå tittel, beskrivelse og kategori.', 'image_analysis', NULL,
'Analyser dette bildet av en leke og gi meg:

1. En kort, engasjerende tittel på norsk (maks 50 tegn) - UTEN anførselstegn
2. En detaljert beskrivelse på norsk (100-200 ord) som inkluderer:
   - Type leke (f.eks. LEGO, dukke, bilbane, actionfigur, etc.)
   - Merke/produsent hvis synlig
   - Farger og viktige designelementer
   - Antatt aldersgruppe
   - Synlige detaljer om tilstand
3. Velg den beste kategorien fra denne listen:
   - leker, kort, brettspill, puslespill, bøker, dukker, biler
4. Estimer markedsprisen NY i norske kroner

Svar kun med gyldig JSON:
{ "title": "...", "description": "...", "category": "...", "estimatedNewPrice": 299 }',
'[]'::jsonb, NULL, NULL, true),

('estimate_toy_price', 'Prisestimat for leke', 'Brukes for å estimere markedspris basert på bilde og detaljer.', 'listing_writing',
NULL,
'Du er en ekspert på lekevurdering for bruktmarkedet i Norge. 

Analyser denne leken og gi et realistisk prisestimat i NOK basert på:
- Bildet av leken
- Tittel: {{title}}
- Beskrivelse: {{description}}
- Tilstand: {{condition}}
- Kategori: {{category}}

Juster prisen basert på tilstand:
- "som ny": 60% av nypris
- "veldig god": 50% av nypris
- "god": 40% av nypris
- "ok": 30% av nypris
- "defekt": 10% av nypris

Svar i JSON-format (INGENTING ANNET):
{ "price": <tall i NOK>, "report": "<2-3 setninger om hvorfor>" }',
'["title","description","condition","category"]'::jsonb, 0.3, 500, true),

('offer_ai_assistant', 'Tilbudsassistent', 'Hyggelig AI-melding når et tilbud sendes.', 'general',
'Du er en entusiastisk og positiv AI-assistent for barn.',
'Du er en superhyggelig og kul AI-assistent som hjelper barn med lekebytter!

Situasjonen:
- {{userName}} tilbyr leker verdt {{offeredValue}} coins
- De ønsker leker verdt {{requestedValue}} coins
- Forskjell: {{valueDiff}} coins ({{percentDiff}}%)

Gi EN KORT, VELDIG KUL melding (max 2 setninger) som hilser på {{userName}}, gir en morsom vurdering og bruker emojis. Vær positiv!',
'["userName","offeredValue","requestedValue","valueDiff","percentDiff"]'::jsonb, NULL, NULL, false)
ON CONFLICT (template_key) DO NOTHING;