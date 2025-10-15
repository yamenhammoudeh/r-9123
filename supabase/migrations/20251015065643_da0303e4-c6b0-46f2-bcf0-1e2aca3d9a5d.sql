-- Add auth provider settings to admin_settings table
-- Insert default auth provider settings
INSERT INTO admin_settings (category, setting_key, setting_value, updated_by)
VALUES
  ('auth', 'email_enabled', '{"enabled": true}'::jsonb, NULL),
  ('auth', 'phone_enabled', '{"enabled": false}'::jsonb, NULL),
  ('auth', 'google_enabled', '{"enabled": false}'::jsonb, NULL),
  ('auth', 'google_credentials', '{"client_id": "", "client_secret": ""}'::jsonb, NULL),
  ('auth', 'facebook_enabled', '{"enabled": false}'::jsonb, NULL),
  ('auth', 'facebook_credentials', '{"app_id": "", "app_secret": ""}'::jsonb, NULL),
  ('auth', 'apple_enabled', '{"enabled": false}'::jsonb, NULL),
  ('auth', 'apple_credentials', '{"service_id": "", "team_id": "", "key_id": "", "private_key": ""}'::jsonb, NULL)
ON CONFLICT (setting_key) DO NOTHING;