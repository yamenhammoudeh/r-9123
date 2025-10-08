-- Allow public to view active listings
CREATE POLICY "Public can view active listings"
ON public.listings
FOR SELECT
USING (status = 'active');

-- Allow public to view profiles (needed for seller info)
CREATE POLICY "Public can view profiles"
ON public.profiles
FOR SELECT
USING (true);