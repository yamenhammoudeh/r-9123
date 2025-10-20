-- Create unique constraint on admin_settings if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'admin_settings_unique_key_category'
  ) THEN
    ALTER TABLE admin_settings 
    ADD CONSTRAINT admin_settings_unique_key_category UNIQUE (setting_key, category);
  END IF;
END$$;

-- Add Vipps configuration to admin_settings
INSERT INTO admin_settings (setting_key, category, setting_value)
VALUES 
  ('vipps_enabled', 'auth', '{"enabled": false}'::jsonb),
  ('vipps_credentials', 'auth', '{"client_id": "", "client_secret": "", "merchant_serial_number": ""}'::jsonb)
ON CONFLICT (setting_key, category) DO NOTHING;