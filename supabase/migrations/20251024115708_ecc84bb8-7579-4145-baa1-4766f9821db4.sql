-- Add product tour tracking column to profiles
ALTER TABLE profiles 
ADD COLUMN has_seen_product_tour BOOLEAN DEFAULT FALSE;