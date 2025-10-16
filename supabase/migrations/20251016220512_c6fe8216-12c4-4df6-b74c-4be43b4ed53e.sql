-- Create currencies table
CREATE TABLE public.currencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,
  symbol TEXT,
  is_default BOOLEAN DEFAULT false,
  is_active BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.currencies ENABLE ROW LEVEL SECURITY;

-- Trigger for updated_at
CREATE TRIGGER update_currencies_updated_at 
  BEFORE UPDATE ON public.currencies 
  FOR EACH ROW 
  EXECUTE FUNCTION public.update_updated_at_column();

-- Constraint for only one default currency
CREATE UNIQUE INDEX unique_default_currency 
  ON public.currencies (is_default) 
  WHERE is_default = true;

-- RLS Policies
CREATE POLICY "Anyone can view active currencies"
  ON public.currencies FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admins can insert currencies"
  ON public.currencies FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update currencies"
  ON public.currencies FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete currencies"
  ON public.currencies FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Insert default currencies
INSERT INTO public.currencies (name, code, symbol, is_default, is_active, display_order) VALUES
  ('Coins', 'coins', null, true, true, 1),
  ('Norske kroner', 'NOK', 'kr', false, true, 2),
  ('US Dollar', 'USD', '$', false, true, 3),
  ('Euro', 'EUR', '€', false, true, 4),
  ('Britiske pund', 'GBP', '£', false, true, 5),
  ('Svenske kroner', 'SEK', 'kr', false, true, 6),
  ('Danske kroner', 'DKK', 'kr', false, true, 7);