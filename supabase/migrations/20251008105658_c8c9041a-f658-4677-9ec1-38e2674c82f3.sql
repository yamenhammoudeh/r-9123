-- Create parent_child_links table
CREATE TABLE public.parent_child_links (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  child_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  linked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  link_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  UNIQUE(child_id)
);

-- Enable RLS
ALTER TABLE public.parent_child_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies for parent_child_links
CREATE POLICY "Parents can view their linked children"
ON public.parent_child_links
FOR SELECT
USING (auth.uid() = parent_id OR auth.uid() = child_id);

CREATE POLICY "Parents can create links"
ON public.parent_child_links
FOR INSERT
WITH CHECK (auth.uid() = parent_id);

CREATE POLICY "Users can update their own links"
ON public.parent_child_links
FOR UPDATE
USING (auth.uid() = parent_id OR auth.uid() = child_id);

-- Add parent_approved to offers table
ALTER TABLE public.offers
ADD COLUMN parent_approved BOOLEAN DEFAULT false;

-- Add parent_approved to exchange_meetings table
ALTER TABLE public.exchange_meetings
ADD COLUMN parent_approved BOOLEAN DEFAULT false;

-- Function to notify parent when child accepts offer
CREATE OR REPLACE FUNCTION notify_parent_offer_accepted()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  parent_user_id UUID;
  listing_title TEXT;
BEGIN
  -- Get parent_id from parent_child_links
  SELECT parent_id INTO parent_user_id
  FROM parent_child_links
  WHERE child_id = NEW.to_user_id AND status = 'active';
  
  -- If child has a parent, notify them
  IF parent_user_id IS NOT NULL THEN
    -- Get listing title
    SELECT title INTO listing_title
    FROM listings
    WHERE id = NEW.listing_id;
    
    INSERT INTO notifications (user_id, type, title, message, link_url)
    VALUES (
      parent_user_id,
      'offer_needs_approval',
      'Tilbud trenger godkjenning',
      'Barnet ditt har godtatt et tilbud på "' || listing_title || '"',
      '/parent-dashboard'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger when offer status changes to accepted
CREATE TRIGGER on_offer_accepted
AFTER UPDATE OF status ON public.offers
FOR EACH ROW
WHEN (NEW.status = 'accepted' AND OLD.status != 'accepted')
EXECUTE FUNCTION notify_parent_offer_accepted();

-- Function to notify parent when meeting is arranged
CREATE OR REPLACE FUNCTION notify_parent_meeting_arranged()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  parent_user_id UUID;
  child_user_id UUID;
  listing_title TEXT;
BEGIN
  -- Get child_id from the offer
  SELECT to_user_id INTO child_user_id
  FROM offers
  WHERE id = NEW.offer_id;
  
  -- Get parent_id
  SELECT parent_id INTO parent_user_id
  FROM parent_child_links
  WHERE child_id = child_user_id AND status = 'active';
  
  -- If child has a parent, notify them
  IF parent_user_id IS NOT NULL THEN
    -- Get listing title
    SELECT l.title INTO listing_title
    FROM offers o
    JOIN listings l ON l.id = o.listing_id
    WHERE o.id = NEW.offer_id;
    
    INSERT INTO notifications (user_id, type, title, message, link_url)
    VALUES (
      parent_user_id,
      'meeting_needs_approval',
      'Møte trenger godkjenning',
      'Barnet ditt har planlagt et møte for "' || listing_title || '" den ' || 
      COALESCE(NEW.meeting_date::TEXT, 'TBA') || ' kl ' || COALESCE(NEW.meeting_time::TEXT, 'TBA'),
      '/parent-dashboard'
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger when meeting is created
CREATE TRIGGER on_meeting_arranged
AFTER INSERT ON public.exchange_meetings
FOR EACH ROW
EXECUTE FUNCTION notify_parent_meeting_arranged();

-- Function to notify child when parent links them
CREATE OR REPLACE FUNCTION notify_child_parent_linked()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  parent_name TEXT;
BEGIN
  -- Get parent name
  SELECT full_name INTO parent_name
  FROM profiles
  WHERE id = NEW.parent_id;
  
  INSERT INTO notifications (user_id, type, title, message, link_url)
  VALUES (
    NEW.child_id,
    'parent_linked',
    'Forelder koblet! 🎉',
    'Du er nå koblet til ' || parent_name,
    '/settings'
  );
  
  RETURN NEW;
END;
$$;

-- Trigger when parent links child
CREATE TRIGGER on_parent_child_linked
AFTER INSERT ON public.parent_child_links
FOR EACH ROW
EXECUTE FUNCTION notify_child_parent_linked();