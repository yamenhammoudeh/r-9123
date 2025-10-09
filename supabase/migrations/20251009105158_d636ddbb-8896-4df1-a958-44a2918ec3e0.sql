-- Change listing_type to array to support multiple types
-- First, update existing data to be arrays
UPDATE listings 
SET listing_type = CASE 
  WHEN listing_type = 'swap' THEN 'swap'
  WHEN listing_type = 'sell' THEN 'swap'
  WHEN listing_type = 'giveaway' THEN 'swap'
  ELSE 'swap'
END;

-- Add new column for additional options (sell or giveaway)
ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS additional_option text;

-- Update existing listings with price to have 'sell' as additional option
UPDATE listings 
SET additional_option = 'sell'
WHERE price IS NOT NULL AND price > 0;

-- Add comment to clarify the schema
COMMENT ON COLUMN listings.listing_type IS 'Primary type - always swap for toys';
COMMENT ON COLUMN listings.additional_option IS 'Optional: sell or giveaway';