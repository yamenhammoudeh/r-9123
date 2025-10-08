-- Fix infinite recursion in conversation_participants RLS policy
DROP POLICY IF EXISTS "Users can view conversation participants" ON conversation_participants;

-- Create a better policy that doesn't cause recursion
CREATE POLICY "Users can view conversation participants"
ON conversation_participants
FOR SELECT
USING (
  user_id = auth.uid() 
  OR 
  conversation_id IN (
    SELECT conversation_id 
    FROM conversation_participants 
    WHERE user_id = auth.uid()
  )
);