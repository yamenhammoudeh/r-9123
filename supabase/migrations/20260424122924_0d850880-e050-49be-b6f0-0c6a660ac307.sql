-- Phase 1: Extend notifications table
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS image_url text,
  ADD COLUMN IF NOT EXISTS entity_type text,
  ADD COLUMN IF NOT EXISTS entity_id uuid,
  ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, read, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_entity
  ON public.notifications (user_id, entity_type, entity_id);

-- Allow the system (SECURITY DEFINER triggers) to insert notifications.
-- Users themselves still cannot insert notifications directly.
DROP POLICY IF EXISTS "System can insert notifications" ON public.notifications;
CREATE POLICY "System can insert notifications"
  ON public.notifications
  FOR INSERT
  WITH CHECK (true);

-- Phase 7: Trigger - notify on new offer
CREATE OR REPLACE FUNCTION public.notify_on_new_offer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name text;
  listing_title text;
  listing_image text;
  notif_message text;
BEGIN
  SELECT full_name INTO sender_name FROM public.profiles WHERE id = NEW.from_user_id;
  SELECT title, COALESCE(images[1], NULL) INTO listing_title, listing_image
    FROM public.listings WHERE id = NEW.listing_id;

  IF NEW.offer_type = 'swap' THEN
    notif_message := COALESCE(sender_name, 'En bruker') || ' vil bytte med deg på "' || COALESCE(listing_title, 'leken din') || '"';
  ELSIF NEW.offer_type = 'buy' THEN
    notif_message := COALESCE(sender_name, 'En bruker') || ' tilbyr ' || COALESCE(NEW.coin_amount, 0) || ' mynter for "' || COALESCE(listing_title, 'leken din') || '"';
  ELSE
    notif_message := COALESCE(sender_name, 'En bruker') || ' har sendt et tilbud på "' || COALESCE(listing_title, 'leken din') || '"';
  END IF;

  INSERT INTO public.notifications (
    user_id, type, title, message, link_url,
    image_url, entity_type, entity_id, meta
  ) VALUES (
    NEW.to_user_id,
    'offer_new',
    'Nytt tilbud 🔔',
    notif_message,
    '/offers/' || NEW.id,
    listing_image,
    'offer',
    NEW.id,
    jsonb_build_object(
      'offer_type', NEW.offer_type,
      'coin_amount', NEW.coin_amount,
      'from_user_id', NEW.from_user_id,
      'listing_id', NEW.listing_id,
      'listing_title', listing_title
    )
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_new_offer ON public.offers;
CREATE TRIGGER trg_notify_on_new_offer
  AFTER INSERT ON public.offers
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_new_offer();

-- Phase 7: Trigger - notify on offer status change
CREATE OR REPLACE FUNCTION public.notify_on_offer_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recipient uuid;
  other_party_name text;
  listing_title text;
  listing_image text;
  notif_title text;
  notif_message text;
BEGIN
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  -- The person who sent the original offer is the one who needs to know about acceptance/decline/counter
  recipient := NEW.from_user_id;

  SELECT full_name INTO other_party_name FROM public.profiles WHERE id = NEW.to_user_id;
  SELECT title, COALESCE(images[1], NULL) INTO listing_title, listing_image
    FROM public.listings WHERE id = NEW.listing_id;

  IF NEW.status = 'accepted' THEN
    notif_title := 'Tilbud akseptert! 🎉';
    notif_message := COALESCE(other_party_name, 'Mottakeren') || ' godtok tilbudet ditt på "' || COALESCE(listing_title, 'en leke') || '"';
  ELSIF NEW.status = 'declined' OR NEW.status = 'rejected' THEN
    notif_title := 'Tilbud avslått';
    notif_message := COALESCE(other_party_name, 'Mottakeren') || ' avslo tilbudet ditt på "' || COALESCE(listing_title, 'en leke') || '"';
  ELSIF NEW.status = 'countered' THEN
    notif_title := 'Mottilbud mottatt';
    notif_message := COALESCE(other_party_name, 'Mottakeren') || ' har sendt deg et mottilbud på "' || COALESCE(listing_title, 'en leke') || '"';
  ELSIF NEW.status = 'completed' THEN
    notif_title := 'Bytte fullført ✅';
    notif_message := 'Byttet på "' || COALESCE(listing_title, 'en leke') || '" er fullført';
  ELSIF NEW.status = 'cancelled' THEN
    notif_title := 'Bytte avlyst';
    notif_message := 'Byttet på "' || COALESCE(listing_title, 'en leke') || '" ble avlyst';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (
    user_id, type, title, message, link_url,
    image_url, entity_type, entity_id, meta
  ) VALUES (
    recipient,
    'offer_status_' || NEW.status,
    notif_title,
    notif_message,
    '/offers/' || NEW.id,
    listing_image,
    'offer',
    NEW.id,
    jsonb_build_object(
      'status', NEW.status,
      'offer_type', NEW.offer_type,
      'listing_id', NEW.listing_id,
      'listing_title', listing_title
    )
  );

  -- For completed/cancelled, also notify the other side
  IF NEW.status IN ('completed', 'cancelled') THEN
    INSERT INTO public.notifications (
      user_id, type, title, message, link_url,
      image_url, entity_type, entity_id, meta
    ) VALUES (
      NEW.to_user_id,
      'offer_status_' || NEW.status,
      notif_title,
      notif_message,
      '/offers/' || NEW.id,
      listing_image,
      'offer',
      NEW.id,
      jsonb_build_object(
        'status', NEW.status,
        'offer_type', NEW.offer_type,
        'listing_id', NEW.listing_id,
        'listing_title', listing_title
      )
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_offer_status_change ON public.offers;
CREATE TRIGGER trg_notify_on_offer_status_change
  AFTER UPDATE OF status ON public.offers
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_offer_status_change();

-- Phase 7: Trigger - notify on new message
CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name text;
  listing_id_val uuid;
  listing_title text;
  listing_image text;
  preview text;
  participant record;
BEGIN
  SELECT full_name INTO sender_name FROM public.profiles WHERE id = NEW.sender_id;
  SELECT listing_id INTO listing_id_val FROM public.conversations WHERE id = NEW.conversation_id;

  IF listing_id_val IS NOT NULL THEN
    SELECT title, COALESCE(images[1], NULL) INTO listing_title, listing_image
      FROM public.listings WHERE id = listing_id_val;
  END IF;

  preview := COALESCE(LEFT(NEW.content, 100), 'Du har fått en ny melding');

  FOR participant IN
    SELECT user_id FROM public.conversation_participants
    WHERE conversation_id = NEW.conversation_id AND user_id <> NEW.sender_id
  LOOP
    -- Respect notification preference
    IF EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = participant.user_id AND COALESCE(notification_messages, true) = true
    ) THEN
      INSERT INTO public.notifications (
        user_id, type, title, message, link_url,
        image_url, entity_type, entity_id, meta
      ) VALUES (
        participant.user_id,
        'message',
        'Ny melding fra ' || COALESCE(sender_name, 'En bruker'),
        preview,
        '/messages/' || NEW.conversation_id,
        listing_image,
        'message',
        NEW.conversation_id,
        jsonb_build_object(
          'sender_id', NEW.sender_id,
          'message_id', NEW.id,
          'conversation_id', NEW.conversation_id,
          'listing_id', listing_id_val,
          'listing_title', listing_title
        )
      );
    END IF;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_new_message ON public.messages;
CREATE TRIGGER trg_notify_on_new_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_new_message();