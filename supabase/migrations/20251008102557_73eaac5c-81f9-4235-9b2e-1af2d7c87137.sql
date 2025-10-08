-- Create offer_items table for multiple toys per offer
CREATE TABLE public.offer_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id UUID NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add counter_offer_id to offers table
ALTER TABLE public.offers
ADD COLUMN counter_offer_id UUID REFERENCES public.offers(id) ON DELETE SET NULL;

-- Update offers table to allow null listing_id (since we now use offer_items)
ALTER TABLE public.offers
ALTER COLUMN listing_id DROP NOT NULL;

-- Enable RLS on offer_items
ALTER TABLE public.offer_items ENABLE ROW LEVEL SECURITY;

-- RLS policies for offer_items
CREATE POLICY "Users can view offer items for their offers"
ON public.offer_items
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.offers
    WHERE offers.id = offer_items.offer_id
    AND (offers.from_user_id = auth.uid() OR offers.to_user_id = auth.uid())
  )
);

CREATE POLICY "Users can create offer items for their offers"
ON public.offer_items
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.offers
    WHERE offers.id = offer_items.offer_id
    AND offers.from_user_id = auth.uid()
  )
);

-- Create index for performance
CREATE INDEX idx_offer_items_offer_id ON public.offer_items(offer_id);
CREATE INDEX idx_offers_counter_offer_id ON public.offers(counter_offer_id);