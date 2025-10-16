-- Create favorite_folders table
CREATE TABLE IF NOT EXISTS public.favorite_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.favorite_folders ENABLE ROW LEVEL SECURITY;

-- RLS Policies for favorite_folders
CREATE POLICY "Users can view own folders"
  ON public.favorite_folders
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own folders"
  ON public.favorite_folders
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own folders"
  ON public.favorite_folders
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own folders"
  ON public.favorite_folders
  FOR DELETE
  USING (auth.uid() = user_id);

-- Add folder_id to favorites table
ALTER TABLE public.favorites 
ADD COLUMN IF NOT EXISTS folder_id UUID REFERENCES public.favorite_folders(id) ON DELETE SET NULL;

-- Create trigger for updating updated_at
CREATE TRIGGER update_favorite_folders_updated_at
  BEFORE UPDATE ON public.favorite_folders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();