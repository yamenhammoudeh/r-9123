-- Fix RLS: ensure admins can UPDATE with WITH CHECK, and improve default trigger to run on INSERT too
DO $$ BEGIN
  -- Drop and recreate UPDATE policy with WITH CHECK
  IF EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'currencies' AND policyname = 'Admins can update currencies'
  ) THEN
    DROP POLICY "Admins can update currencies" ON public.currencies;
  END IF;
END $$;

CREATE POLICY "Admins can update currencies"
ON public.currencies
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Update trigger to handle INSERT and UPDATE when setting a default
DROP TRIGGER IF EXISTS ensure_single_default_currency ON public.currencies;

CREATE OR REPLACE FUNCTION public.handle_default_currency()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_default = true THEN
    UPDATE public.currencies
    SET is_default = false
    WHERE id != NEW.id AND is_default = true;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER ensure_single_default_currency
  BEFORE INSERT OR UPDATE ON public.currencies
  FOR EACH ROW
  WHEN (NEW.is_default = true)
  EXECUTE FUNCTION public.handle_default_currency();