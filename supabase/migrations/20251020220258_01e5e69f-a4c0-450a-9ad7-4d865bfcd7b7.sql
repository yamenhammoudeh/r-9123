-- Make user_id nullable in phone_verification_attempts since users aren't logged in yet
ALTER TABLE phone_verification_attempts 
ALTER COLUMN user_id DROP NOT NULL;

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_phone_verification_attempts_phone 
ON phone_verification_attempts(phone_number, last_attempt_at DESC);

-- Insert default SMS configuration if not exists
INSERT INTO admin_settings (category, setting_key, setting_value)
VALUES ('sms', 'twilio_config', '{
  "account_sid": "",
  "auth_token": "",
  "phone_number": ""
}'::jsonb)
ON CONFLICT (category, setting_key) DO NOTHING;