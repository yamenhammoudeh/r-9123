-- Add hashed contact columns to profiles for friend matching
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS hashed_email TEXT,
ADD COLUMN IF NOT EXISTS hashed_phone TEXT;

-- Create indexes for efficient friend matching
CREATE INDEX IF NOT EXISTS idx_profiles_hashed_email ON public.profiles(hashed_email);
CREATE INDEX IF NOT EXISTS idx_profiles_hashed_phone ON public.profiles(hashed_phone);

-- Function to hash and populate existing user data
CREATE OR REPLACE FUNCTION public.populate_profile_hashes()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  salt TEXT;
  profile_record RECORD;
BEGIN
  -- Get the salt from secrets (same salt used in import-contacts)
  salt := current_setting('app.settings.contact_hash_salt', true);
  
  -- If no salt configured, exit
  IF salt IS NULL THEN
    RAISE NOTICE 'No contact hash salt configured';
    RETURN;
  END IF;

  -- Update profiles with hashed email and phone
  FOR profile_record IN 
    SELECT id, 
           (SELECT email FROM auth.users WHERE id = profiles.id) as email,
           phone_number
    FROM profiles 
    WHERE hashed_email IS NULL OR hashed_phone IS NULL
  LOOP
    UPDATE profiles
    SET 
      hashed_email = CASE 
        WHEN profile_record.email IS NOT NULL 
        THEN encode(hmac(lower(trim(profile_record.email)), salt, 'sha256'), 'hex')
        ELSE NULL 
      END,
      hashed_phone = CASE 
        WHEN profile_record.phone_number IS NOT NULL 
        THEN encode(hmac(regexp_replace(profile_record.phone_number, '[^0-9+]', '', 'g'), salt, 'sha256'), 'hex')
        ELSE NULL
      END
    WHERE id = profile_record.id;
  END LOOP;
END;
$$;