-- Add address fields to profiles table
ALTER TABLE public.profiles
ADD COLUMN home_address TEXT,
ADD COLUMN school_address TEXT,
ADD COLUMN meeting_address TEXT;