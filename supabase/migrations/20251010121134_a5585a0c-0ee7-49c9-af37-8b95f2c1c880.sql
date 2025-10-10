-- Create site_logo bucket for storing the website logo
INSERT INTO storage.buckets (id, name, public)
VALUES ('site-logo', 'site-logo', true)
ON CONFLICT (id) DO NOTHING;

-- Create RLS policy for admins to upload/update logo
CREATE POLICY "Admins can upload site logo"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'site-logo' AND
  (SELECT has_role(auth.uid(), 'admin'::app_role))
);

CREATE POLICY "Admins can update site logo"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
  bucket_id = 'site-logo' AND
  (SELECT has_role(auth.uid(), 'admin'::app_role))
);

CREATE POLICY "Admins can delete site logo"
ON storage.objects
FOR DELETE
TO authenticated
USING (
  bucket_id = 'site-logo' AND
  (SELECT has_role(auth.uid(), 'admin'::app_role))
);

-- Anyone can view the logo
CREATE POLICY "Anyone can view site logo"
ON storage.objects
FOR SELECT
USING (bucket_id = 'site-logo');