-- Create onboarding_slides table
CREATE TABLE IF NOT EXISTS public.onboarding_slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slide_order INTEGER NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  button_text TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.onboarding_slides ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read active slides
CREATE POLICY "Anyone can view active onboarding slides"
ON public.onboarding_slides
FOR SELECT
USING (active = true);

-- Only admins can manage slides
CREATE POLICY "Admins can insert onboarding slides"
ON public.onboarding_slides
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update onboarding slides"
ON public.onboarding_slides
FOR UPDATE
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete onboarding slides"
ON public.onboarding_slides
FOR DELETE
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_onboarding_slides_updated_at
BEFORE UPDATE ON public.onboarding_slides
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Seed initial onboarding data
INSERT INTO public.onboarding_slides (slide_order, title, description, image_url, button_text) VALUES
(1, 'Velkommen!', 'Den enkleste måten å bytte leker på', '/src/assets/onboarding-splash.jpg', NULL),
(2, 'Ta et bilde - vi gjør resten', 'Appen genererer automatisk profesjonelle bilder, beskrivelser, adresse og pris fra ett enkelt bilde', '/src/assets/onboarding-camera.jpg', NULL),
(3, 'Finn leker du vil ha', 'Bla gjennom leker i nærheten og foreslå bytte eller kjøp', '/src/assets/onboarding-exchange.jpg', NULL),
(4, 'Tjen coins!', '10 coins per leke, 20 for å verve en venn', '/src/assets/onboarding-coins.jpg', NULL),
(5, 'Alltid nye leker å leke med', 'Selg gamle leker og få alltid noe nytt å leke med.', '/src/assets/onboarding-rewards.jpg', 'Start Lekebytte!');

-- Create storage bucket for onboarding images
INSERT INTO storage.buckets (id, name, public)
VALUES ('onboarding-images', 'onboarding-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for onboarding images
CREATE POLICY "Anyone can view onboarding images"
ON storage.objects
FOR SELECT
USING (bucket_id = 'onboarding-images');

CREATE POLICY "Admins can upload onboarding images"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'onboarding-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update onboarding images"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'onboarding-images' AND has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete onboarding images"
ON storage.objects
FOR DELETE
USING (bucket_id = 'onboarding-images' AND has_role(auth.uid(), 'admin'::app_role));