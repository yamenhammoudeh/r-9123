-- Create coin_transfers table for tracking transfers between users
CREATE TABLE IF NOT EXISTS public.coin_transfers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  from_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  to_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount > 0),
  message TEXT,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT different_users CHECK (from_user_id != to_user_id)
);

-- Enable RLS
ALTER TABLE public.coin_transfers ENABLE ROW LEVEL SECURITY;

-- Users can view transfers they sent or received
CREATE POLICY "Users can view their own transfers"
ON public.coin_transfers
FOR SELECT
USING (auth.uid() = from_user_id OR auth.uid() = to_user_id);

-- Users can create transfers
CREATE POLICY "Users can create transfers"
ON public.coin_transfers
FOR INSERT
WITH CHECK (auth.uid() = from_user_id);

-- Create index for better performance
CREATE INDEX idx_coin_transfers_from_user ON public.coin_transfers(from_user_id);
CREATE INDEX idx_coin_transfers_to_user ON public.coin_transfers(to_user_id);