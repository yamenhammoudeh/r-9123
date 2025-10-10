-- Fix ambiguous column reference in notify_followers_on_new_listing by qualifying columns and avoiding name clashes
CREATE OR REPLACE FUNCTION public.notify_followers_on_new_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _follower_ids UUID[];
  _follower_id UUID;
  _user_name TEXT;
BEGIN
  -- Get user's name from profiles
  SELECT p.full_name INTO _user_name
  FROM public.profiles p
  WHERE p.id = NEW.user_id;

  -- Get all followers (qualify columns to avoid ambiguity)
  SELECT array_agg(uf.follower_id) INTO _follower_ids
  FROM public.user_follows AS uf
  WHERE uf.following_id = NEW.user_id;

  -- Notify each follower
  IF _follower_ids IS NOT NULL THEN
    FOREACH _follower_id IN ARRAY _follower_ids LOOP
      INSERT INTO public.notifications (user_id, type, title, message, link_url)
      VALUES (
        _follower_id,
        'new_listing_from_followed',
        'Ny leke fra ' || _user_name,
        _user_name || ' har lagt ut "' || NEW.title || '"',
        '/listing/' || NEW.id
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;