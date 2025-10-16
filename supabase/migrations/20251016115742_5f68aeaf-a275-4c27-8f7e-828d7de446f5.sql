-- Add viewed column to offers table
ALTER TABLE offers ADD COLUMN IF NOT EXISTS viewed boolean DEFAULT false;

-- Update RLS policy to allow users to update viewed status on offers they received
CREATE POLICY "Users can update viewed status on received offers"
ON offers
FOR UPDATE
USING (auth.uid() = to_user_id)
WITH CHECK (auth.uid() = to_user_id);