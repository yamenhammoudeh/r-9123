-- Add privacy columns for address visibility in listings
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS hide_home_address BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS hide_school_address BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS hide_meeting_address BOOLEAN DEFAULT false;