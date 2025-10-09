-- Add cover_image_url to profiles table
ALTER TABLE profiles 
ADD COLUMN cover_image_url TEXT;

-- Create user_follows table
CREATE TABLE user_follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- Enable RLS on user_follows
ALTER TABLE user_follows ENABLE ROW LEVEL SECURITY;

-- RLS policies for user_follows
CREATE POLICY "Anyone can view follows"
  ON user_follows FOR SELECT
  USING (true);

CREATE POLICY "Users can follow others"
  ON user_follows FOR INSERT
  WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow"
  ON user_follows FOR DELETE
  USING (auth.uid() = follower_id);

-- Create storage bucket for cover images
INSERT INTO storage.buckets (id, name, public)
VALUES ('covers', 'covers', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for covers bucket
CREATE POLICY "Cover images are publicly accessible"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'covers');

CREATE POLICY "Users can upload their own cover"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'covers' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update their own cover"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'covers' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete their own cover"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'covers' AND 
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Create notification trigger for followers
CREATE OR REPLACE FUNCTION notify_followers_on_new_listing()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  follower_ids UUID[];
  follower_id UUID;
  user_name TEXT;
BEGIN
  -- Get user's name
  SELECT full_name INTO user_name
  FROM profiles
  WHERE id = NEW.user_id;

  -- Get all followers
  SELECT array_agg(follower_id) INTO follower_ids
  FROM user_follows
  WHERE following_id = NEW.user_id;

  -- Notify each follower
  IF follower_ids IS NOT NULL THEN
    FOREACH follower_id IN ARRAY follower_ids
    LOOP
      INSERT INTO notifications (user_id, type, title, message, link_url)
      VALUES (
        follower_id,
        'new_listing_from_followed',
        'Ny leke fra ' || user_name,
        user_name || ' har lagt ut "' || NEW.title || '"',
        '/listing/' || NEW.id
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trigger_notify_followers
  AFTER INSERT ON listings
  FOR EACH ROW
  EXECUTE FUNCTION notify_followers_on_new_listing();