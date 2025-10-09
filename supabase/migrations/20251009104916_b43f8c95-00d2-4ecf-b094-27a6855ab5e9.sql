-- Drop the existing trigger and function with CASCADE
DROP TRIGGER IF EXISTS notify_on_child_listing_created ON listings CASCADE;
DROP TRIGGER IF EXISTS notify_child_listing ON listings CASCADE;
DROP FUNCTION IF EXISTS public.notify_on_child_listing() CASCADE;

-- Create updated function that notifies when child creates listing (but listing is already active)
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
  child_role TEXT;
BEGIN
  -- Get user role
  SELECT role::text INTO child_role
  FROM user_roles
  WHERE user_id = NEW.user_id
  LIMIT 1;

  -- Only proceed if user is a child
  IF child_role != 'child' THEN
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
      'listing_created',
      'Barnet ditt la ut en leke',
      child_name || ' har lagt ut "' || NEW.title || '" til ' || 
      CASE 
        WHEN NEW.listing_type = 'swap' THEN 'bytte'
        WHEN NEW.listing_type = 'sell' THEN 'salg'
        ELSE 'bortgivning'
      END,
      '/listing/' || NEW.id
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
      'listing_created',
      'Ny leke publisert',
      child_name || ' har lagt ut "' || NEW.title || '"',
      '/listing/' || NEW.id
    WHERE unnest(admin_ids) IS NOT NULL;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger for new listings
CREATE TRIGGER notify_on_child_listing_created
AFTER INSERT ON listings
FOR EACH ROW
EXECUTE FUNCTION public.notify_on_child_listing();