-- Create trigger function to handle default currency switching
CREATE OR REPLACE FUNCTION public.handle_default_currency()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- If setting a currency as default
  IF NEW.is_default = true THEN
    -- Unset all other currencies as default
    UPDATE public.currencies
    SET is_default = false
    WHERE id != NEW.id AND is_default = true;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to run before update
CREATE TRIGGER ensure_single_default_currency
  BEFORE UPDATE ON public.currencies
  FOR EACH ROW
  WHEN (NEW.is_default = true)
  EXECUTE FUNCTION public.handle_default_currency();