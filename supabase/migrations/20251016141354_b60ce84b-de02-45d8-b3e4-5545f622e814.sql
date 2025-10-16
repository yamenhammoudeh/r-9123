-- Create phone verification attempts table
CREATE TABLE public.phone_verification_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number TEXT NOT NULL,
  verification_code TEXT NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  verified BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  attempt_count INTEGER NOT NULL DEFAULT 1,
  last_attempt_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.phone_verification_attempts ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own verification attempts"
ON public.phone_verification_attempts
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own verification attempts"
ON public.phone_verification_attempts
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own verification attempts"
ON public.phone_verification_attempts
FOR UPDATE
USING (auth.uid() = user_id);

-- Create index for faster lookups
CREATE INDEX idx_phone_verification_user_id ON public.phone_verification_attempts(user_id);
CREATE INDEX idx_phone_verification_expires_at ON public.phone_verification_attempts(expires_at);

-- Insert default SMS settings for admin
INSERT INTO public.admin_settings (category, setting_key, setting_value)
VALUES ('sms', 'twilio_config', '{"account_sid": "", "auth_token": "", "phone_number": ""}'::jsonb)
ON CONFLICT DO NOTHING;