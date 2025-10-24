-- Make user_id nullable in phone_verification_attempts to support unauthenticated verification
ALTER TABLE public.phone_verification_attempts 
ALTER COLUMN user_id DROP NOT NULL;

-- Add index on phone_number for faster lookups during verification
CREATE INDEX IF NOT EXISTS idx_phone_verification_attempts_phone_number 
ON public.phone_verification_attempts(phone_number);

-- Add index on phone_number and verified for cleanup queries
CREATE INDEX IF NOT EXISTS idx_phone_verification_attempts_phone_verified 
ON public.phone_verification_attempts(phone_number, verified) 
WHERE verified = false;