-- Add school_name column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN school_name text;

-- Create exchange_meetings table
CREATE TABLE public.exchange_meetings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  location_type text NOT NULL CHECK (location_type IN ('home', 'school', 'custom', 'post')),
  custom_location text,
  meeting_date date,
  meeting_time time,
  shipping_note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS on exchange_meetings
ALTER TABLE public.exchange_meetings ENABLE ROW LEVEL SECURITY;

-- RLS policies for exchange_meetings
CREATE POLICY "Users can view meetings for their offers"
ON public.exchange_meetings
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.offers
    WHERE offers.id = exchange_meetings.offer_id
    AND (offers.from_user_id = auth.uid() OR offers.to_user_id = auth.uid())
  )
);

CREATE POLICY "Users can create meetings for their accepted offers"
ON public.exchange_meetings
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.offers
    WHERE offers.id = exchange_meetings.offer_id
    AND offers.to_user_id = auth.uid()
    AND offers.status = 'accepted'
  )
);

CREATE POLICY "Users can update their own meetings"
ON public.exchange_meetings
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.offers
    WHERE offers.id = exchange_meetings.offer_id
    AND (offers.from_user_id = auth.uid() OR offers.to_user_id = auth.uid())
  )
);

-- Add trigger for updated_at
CREATE TRIGGER update_exchange_meetings_updated_at
BEFORE UPDATE ON public.exchange_meetings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();