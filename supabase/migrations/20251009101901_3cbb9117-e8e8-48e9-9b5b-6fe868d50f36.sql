-- Function to notify parent and admin when child creates listing
CREATE OR REPLACE FUNCTION public.notify_on_child_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  parent_user_id UUID;
  child_name TEXT;
  admin_ids UUID[];
BEGIN
  -- Only proceed if listing is pending (from a child)
  IF NEW.status != 'pending' THEN
    RETURN NEW;
  END IF;

  -- Get child's name
  SELECT full_name INTO child_name
  FROM profiles
  WHERE id = NEW.user_id;

  -- Get parent_id if child has a linked parent
  SELECT parent_id INTO parent_user_id
  FROM parent_child_links
  WHERE child_id = NEW.user_id AND status = 'active'
  LIMIT 1;

  -- Notify parent if exists
  IF parent_user_id IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, link_url)
    VALUES (
      parent_user_id,
      'listing_needs_approval',
      'Ny leke trenger godkjenning',
      child_name || ' har lagt ut "' || NEW.title || '" og venter på godkjenning',
      '/parent-dashboard'
    );
  END IF;

  -- Get all admin user IDs
  SELECT array_agg(user_id) INTO admin_ids
  FROM user_roles
  WHERE role = 'admin';

  -- Notify all admins
  IF admin_ids IS NOT NULL THEN
    INSERT INTO notifications (user_id, type, title, message, link_url)
    SELECT 
      unnest(admin_ids),
      'listing_needs_approval',
      'Ny leke venter på godkjenning',
      child_name || ' har lagt ut "' || NEW.title || '"',
      '/admin'
    WHERE unnest(admin_ids) IS NOT NULL;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for new listings
DROP TRIGGER IF EXISTS notify_on_child_listing_created ON listings;
CREATE TRIGGER notify_on_child_listing_created
  AFTER INSERT ON listings
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_child_listing();