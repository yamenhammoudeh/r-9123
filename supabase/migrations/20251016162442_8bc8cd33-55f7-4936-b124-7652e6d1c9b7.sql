-- Fix recursive RLS causing blank chat and insert failures
-- 1) Helper function to safely check conversation membership (avoids recursive RLS)
CREATE OR REPLACE FUNCTION public.is_conversation_participant(_user_id uuid, _conversation_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants
    WHERE user_id = _user_id AND conversation_id = _conversation_id
  );
$$;

-- 2) conversation_participants: replace recursive SELECT policy
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'conversation_participants' 
      AND policyname = 'Users can view conversation participants'
  ) THEN
    DROP POLICY "Users can view conversation participants" ON public.conversation_participants;
  END IF;
END $$;

CREATE POLICY "Users can view conversation participants (safe)"
ON public.conversation_participants
FOR SELECT
USING (
  user_id = auth.uid() OR public.is_conversation_participant(auth.uid(), conversation_id)
);

-- Keep insert policy as-is (auth.uid() = user_id)

-- 3) messages policies: use the helper to avoid recursion
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'messages' 
      AND policyname = 'Users can insert messages in own conversations'
  ) THEN
    DROP POLICY "Users can insert messages in own conversations" ON public.messages;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'messages' 
      AND policyname = 'Users can view messages in own conversations'
  ) THEN
    DROP POLICY "Users can view messages in own conversations" ON public.messages;
  END IF;
END $$;

CREATE POLICY "Users can insert messages in own conversations (safe)"
ON public.messages
FOR INSERT
WITH CHECK (
  auth.uid() = sender_id
  AND public.is_conversation_participant(auth.uid(), conversation_id)
);

CREATE POLICY "Users can view messages in own conversations (safe)"
ON public.messages
FOR SELECT
USING (
  public.is_conversation_participant(auth.uid(), conversation_id)
);

-- 4) conversations policy: avoid referencing conversation_participants directly
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'public' 
      AND tablename = 'conversations' 
      AND policyname = 'Users can view own conversations'
  ) THEN
    DROP POLICY "Users can view own conversations" ON public.conversations;
  END IF;
END $$;

CREATE POLICY "Users can view own conversations (safe)"
ON public.conversations
FOR SELECT
USING (
  public.is_conversation_participant(auth.uid(), id)
);
