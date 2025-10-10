-- Create referral_settings table for admin to configure referral rewards
CREATE TABLE IF NOT EXISTS public.referral_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  coins_for_referrer INTEGER NOT NULL DEFAULT 20,
  coins_for_referee INTEGER NOT NULL DEFAULT 20,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_by UUID REFERENCES auth.users(id)
);

-- Insert default settings
INSERT INTO public.referral_settings (coins_for_referrer, coins_for_referee)
VALUES (20, 20);

-- Enable RLS
ALTER TABLE public.referral_settings ENABLE ROW LEVEL SECURITY;

-- Only admins can update settings
CREATE POLICY "Admins can update referral settings"
ON public.referral_settings
FOR UPDATE
USING (public.has_role(auth.uid(), 'admin'));

-- Everyone can view settings
CREATE POLICY "Anyone can view referral settings"
ON public.referral_settings
FOR SELECT
USING (true);

-- Create referrals table to track who referred whom
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referee_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  coins_awarded BOOLEAN DEFAULT false,
  UNIQUE(referee_id)
);

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- Users can view their own referrals
CREATE POLICY "Users can view own referrals"
ON public.referrals
FOR SELECT
USING (auth.uid() = referrer_id OR auth.uid() = referee_id);

-- Create function to award referral coins
CREATE OR REPLACE FUNCTION public.award_referral_coins()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  settings RECORD;
BEGIN
  -- Get current referral settings
  SELECT coins_for_referrer, coins_for_referee INTO settings
  FROM referral_settings
  LIMIT 1;

  -- Award coins to referrer
  UPDATE profiles
  SET coins = coins + settings.coins_for_referrer
  WHERE id = NEW.referrer_id;

  -- Award coins to referee
  UPDATE profiles
  SET coins = coins + settings.coins_for_referee
  WHERE id = NEW.referee_id;

  -- Add wallet transactions
  INSERT INTO wallets (user_id, amount, type, description)
  VALUES 
    (NEW.referrer_id, settings.coins_for_referrer, 'earned', 'Referral reward - friend signed up'),
    (NEW.referee_id, settings.coins_for_referee, 'earned', 'Referral reward - signed up via referral');

  -- Mark coins as awarded
  NEW.coins_awarded = true;

  -- Notify referrer
  INSERT INTO notifications (user_id, type, title, message, link_url)
  VALUES (
    NEW.referrer_id,
    'referral_reward',
    'Verve-belønning! 🎉',
    'Du har fått ' || settings.coins_for_referrer || ' coins for å verve en venn!',
    '/profile'
  );

  RETURN NEW;
END;
$$;

-- Create trigger to award coins when referral is created
CREATE TRIGGER award_referral_coins_trigger
BEFORE INSERT ON public.referrals
FOR EACH ROW
EXECUTE FUNCTION public.award_referral_coins();

-- Add referral_code to profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE DEFAULT substring(md5(random()::text) from 1 for 8);

-- Update existing users to have referral codes
UPDATE public.profiles
SET referral_code = substring(md5(random()::text || id::text) from 1 for 8)
WHERE referral_code IS NULL;
