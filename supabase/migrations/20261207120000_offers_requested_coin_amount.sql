-- Swap offers can ask for a top-up ("mellomlegg") when the offered toys are worth more.
ALTER TABLE public.offers
  ADD COLUMN IF NOT EXISTS requested_coin_amount integer CHECK (requested_coin_amount IS NULL OR requested_coin_amount >= 0);
NOTIFY pgrst, 'reload schema';
