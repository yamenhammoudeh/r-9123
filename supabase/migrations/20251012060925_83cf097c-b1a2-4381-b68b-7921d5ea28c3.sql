-- Create saved_searches table
CREATE TABLE public.saved_searches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  search_name TEXT NOT NULL,
  search_query TEXT,
  categories TEXT[] DEFAULT '{}',
  listing_types TEXT[] DEFAULT '{}',
  max_distance INTEGER,
  min_price NUMERIC,
  max_price NUMERIC,
  condition TEXT,
  sort_by TEXT DEFAULT 'created_at_desc',
  notifications_enabled BOOLEAN DEFAULT false,
  notification_frequency TEXT DEFAULT 'daily',
  last_notified_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create search_notifications table
CREATE TABLE public.search_notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  saved_search_id UUID NOT NULL REFERENCES public.saved_searches(id) ON DELETE CASCADE,
  listing_id UUID NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  read BOOLEAN DEFAULT false
);

-- Enable RLS
ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_notifications ENABLE ROW LEVEL SECURITY;

-- RLS Policies for saved_searches
CREATE POLICY "Users can view their own saved searches"
ON public.saved_searches
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own saved searches"
ON public.saved_searches
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own saved searches"
ON public.saved_searches
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own saved searches"
ON public.saved_searches
FOR DELETE
USING (auth.uid() = user_id);

-- RLS Policies for search_notifications
CREATE POLICY "Users can view their own search notifications"
ON public.search_notifications
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.saved_searches
    WHERE saved_searches.id = search_notifications.saved_search_id
    AND saved_searches.user_id = auth.uid()
  )
);

CREATE POLICY "Users can update their own search notifications"
ON public.search_notifications
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.saved_searches
    WHERE saved_searches.id = search_notifications.saved_search_id
    AND saved_searches.user_id = auth.uid()
  )
);

-- Trigger for updating updated_at
CREATE TRIGGER update_saved_searches_updated_at
BEFORE UPDATE ON public.saved_searches
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();