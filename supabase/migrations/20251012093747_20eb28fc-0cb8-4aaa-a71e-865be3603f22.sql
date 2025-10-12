-- Create categories table with support for subcategories
CREATE TABLE public.categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  emoji TEXT,
  parent_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Everyone can view categories
CREATE POLICY "Anyone can view categories"
ON public.categories
FOR SELECT
USING (true);

-- Only admins can insert categories
CREATE POLICY "Admins can insert categories"
ON public.categories
FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin'));

-- Only admins can update categories
CREATE POLICY "Admins can update categories"
ON public.categories
FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- Only admins can delete categories
CREATE POLICY "Admins can delete categories"
ON public.categories
FOR DELETE
USING (has_role(auth.uid(), 'admin'));

-- Create trigger for updated_at
CREATE TRIGGER update_categories_updated_at
BEFORE UPDATE ON public.categories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default categories with emojis
INSERT INTO public.categories (name, emoji, parent_id, display_order) VALUES
  ('Leker', '🧸', NULL, 1),
  ('Kort', '🃏', NULL, 2),
  ('Brettspill', '🎲', NULL, 3),
  ('Puslespill', '🧩', NULL, 4),
  ('Bøker', '📚', NULL, 5),
  ('Dukker', '👗', NULL, 6),
  ('Biler', '🚗', NULL, 7),
  ('Videospill', '🎮', NULL, 8),
  ('Sport', '⚽', NULL, 9),
  ('Musikk', '🎵', NULL, 10),
  ('Elektronikk', '📱', NULL, 11),
  ('Klær', '👕', NULL, 12);