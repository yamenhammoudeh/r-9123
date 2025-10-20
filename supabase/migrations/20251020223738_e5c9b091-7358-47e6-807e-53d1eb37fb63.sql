-- Add welcome page configuration to admin_settings
INSERT INTO admin_settings (category, setting_key, setting_value)
VALUES 
  ('welcome_page', 'hero_image', '{"url": "", "alt": "Velkommen"}'),
  ('welcome_page', 'title', '{"text": "Velkommen!"}'),
  ('welcome_page', 'subtitle', '{"text": "Ønskelister gjort enkelt"}')
ON CONFLICT (category, setting_key) DO NOTHING;