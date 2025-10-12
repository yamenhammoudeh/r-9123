-- Add phone verification status to profiles
ALTER TABLE public.profiles 
ADD COLUMN phone_verified boolean DEFAULT false,
ADD COLUMN phone_number text;

-- Create index for phone number lookups
CREATE INDEX idx_profiles_phone_number ON public.profiles(phone_number);

-- Update existing users to have phone_verified = false
UPDATE public.profiles SET phone_verified = false WHERE phone_verified IS NULL;