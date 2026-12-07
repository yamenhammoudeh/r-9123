-- Schools and swap days ("byttedag").
-- A teacher registers as a school account, creates a swap day for the whole school or one class,
-- and gets a QR code. Children join with the code; toys posted for the day are grouped on it and
-- hidden from the public feed. When the day ends, the toys are deactivated and stats are frozen.

-- 1. School accounts (teachers / staff)
CREATE TABLE IF NOT EXISTS public.school_accounts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  school_name text NOT NULL,
  school_address text,
  contact_name text,
  contact_role text,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.school_accounts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "School accounts are public" ON public.school_accounts;
CREATE POLICY "School accounts are public" ON public.school_accounts FOR SELECT USING (true);
DROP POLICY IF EXISTS "Register own school account" ON public.school_accounts;
CREATE POLICY "Register own school account" ON public.school_accounts FOR INSERT WITH CHECK (auth.uid() = user_id AND verified = false);
DROP POLICY IF EXISTS "Update own school account" ON public.school_accounts;
CREATE POLICY "Update own school account" ON public.school_accounts FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND verified = (SELECT sa.verified FROM public.school_accounts sa WHERE sa.user_id = auth.uid()));

-- 2. Swap days
CREATE TABLE IF NOT EXISTS public.swap_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  school_name text NOT NULL,
  title text NOT NULL,
  description text,
  audience text NOT NULL DEFAULT 'school' CHECK (audience IN ('school', 'class')),
  class_name text,
  event_date date NOT NULL,
  ends_at timestamptz NOT NULL,
  join_code text NOT NULL UNIQUE,
  closed_at timestamptz,
  stats jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS swap_days_organizer_idx ON public.swap_days (organizer_id);
ALTER TABLE public.swap_days ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Swap days are public" ON public.swap_days;
CREATE POLICY "Swap days are public" ON public.swap_days FOR SELECT USING (true);
DROP POLICY IF EXISTS "Schools create swap days" ON public.swap_days;
CREATE POLICY "Schools create swap days" ON public.swap_days FOR INSERT
  WITH CHECK (auth.uid() = organizer_id AND EXISTS (SELECT 1 FROM public.school_accounts sa WHERE sa.user_id = auth.uid()));
DROP POLICY IF EXISTS "Organizer updates swap day" ON public.swap_days;
CREATE POLICY "Organizer updates swap day" ON public.swap_days FOR UPDATE USING (auth.uid() = organizer_id) WITH CHECK (auth.uid() = organizer_id);
DROP POLICY IF EXISTS "Organizer deletes swap day" ON public.swap_days;
CREATE POLICY "Organizer deletes swap day" ON public.swap_days FOR DELETE USING (auth.uid() = organizer_id);

-- 3. Children taking part
CREATE TABLE IF NOT EXISTS public.swap_day_members (
  swap_day_id uuid NOT NULL REFERENCES public.swap_days(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (swap_day_id, user_id)
);
ALTER TABLE public.swap_day_members ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members are visible" ON public.swap_day_members;
CREATE POLICY "Members are visible" ON public.swap_day_members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Join an open swap day" ON public.swap_day_members;
CREATE POLICY "Join an open swap day" ON public.swap_day_members FOR INSERT WITH CHECK (
  auth.uid() = user_id
  AND EXISTS (SELECT 1 FROM public.swap_days d WHERE d.id = swap_day_id AND d.closed_at IS NULL AND d.ends_at > now())
);
DROP POLICY IF EXISTS "Leave a swap day" ON public.swap_day_members;
CREATE POLICY "Leave a swap day" ON public.swap_day_members FOR DELETE USING (auth.uid() = user_id);

-- 4. Unique toy views during a swap day
CREATE TABLE IF NOT EXISTS public.swap_day_views (
  swap_day_id uuid NOT NULL REFERENCES public.swap_days(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES public.listings(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (listing_id, viewer_id)
);
ALTER TABLE public.swap_day_views ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Views are countable" ON public.swap_day_views;
CREATE POLICY "Views are countable" ON public.swap_day_views FOR SELECT USING (true);
DROP POLICY IF EXISTS "Record own view" ON public.swap_day_views;
CREATE POLICY "Record own view" ON public.swap_day_views FOR INSERT WITH CHECK (auth.uid() = viewer_id);

-- 5. Toys belong to a swap day
ALTER TABLE public.listings ADD COLUMN IF NOT EXISTS swap_day_id uuid REFERENCES public.swap_days(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS listings_swap_day_idx ON public.listings (swap_day_id) WHERE swap_day_id IS NOT NULL;

-- Only members can post to an open swap day.
CREATE OR REPLACE FUNCTION public.check_swap_day_listing()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.swap_day_id IS NULL THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND NEW.swap_day_id IS NOT DISTINCT FROM OLD.swap_day_id THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM swap_days d WHERE d.id = NEW.swap_day_id AND d.closed_at IS NULL AND d.ends_at > now()) THEN
    RAISE EXCEPTION 'Byttedagen er over';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM swap_day_members m WHERE m.swap_day_id = NEW.swap_day_id AND m.user_id = NEW.user_id) THEN
    RAISE EXCEPTION 'Du må bli med på byttedagen først';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS check_swap_day_listing ON public.listings;
CREATE TRIGGER check_swap_day_listing BEFORE INSERT OR UPDATE OF swap_day_id ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.check_swap_day_listing();

-- 6. Close ended swap days: freeze stats, then deactivate their toys. Safe to call often.
CREATE OR REPLACE FUNCTION public.close_ended_swap_days()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  d record;
  n integer := 0;
BEGIN
  FOR d IN SELECT * FROM swap_days WHERE closed_at IS NULL AND ends_at <= now() FOR UPDATE SKIP LOCKED LOOP
    UPDATE swap_days SET
      stats = jsonb_build_object(
        'toys', (SELECT count(*) FROM listings l WHERE l.swap_day_id = d.id),
        'swapped', (SELECT count(*) FROM listings l WHERE l.swap_day_id = d.id AND (
                      l.status IN ('swapped', 'sold')
                      OR EXISTS (SELECT 1 FROM offers o WHERE o.status IN ('accepted', 'completed')
                                 AND (o.listing_id = l.id OR o.swap_listing_id = l.id)))),
        'members', (SELECT count(*) FROM swap_day_members m WHERE m.swap_day_id = d.id),
        'posters', (SELECT count(DISTINCT l.user_id) FROM listings l WHERE l.swap_day_id = d.id),
        'views', (SELECT count(*) FROM swap_day_views v WHERE v.swap_day_id = d.id),
        'value', (SELECT coalesce(sum(l.price), 0) FROM listings l WHERE l.swap_day_id = d.id),
        'categories', (SELECT coalesce(jsonb_object_agg(c, k), '{}'::jsonb) FROM (
                         SELECT l.category c, count(*) k FROM listings l WHERE l.swap_day_id = d.id GROUP BY l.category) x)
      ),
      closed_at = now()
    WHERE id = d.id;
    UPDATE listings SET status = 'inactive' WHERE swap_day_id = d.id AND status = 'active';
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
GRANT EXECUTE ON FUNCTION public.close_ended_swap_days() TO anon, authenticated;

-- 7. Live numbers while the day is running (the frozen stats are used after it ends).
CREATE OR REPLACE FUNCTION public.swap_day_live_stats(p_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'toys', (SELECT count(*) FROM listings l WHERE l.swap_day_id = p_id),
    'members', (SELECT count(*) FROM swap_day_members m WHERE m.swap_day_id = p_id),
    'views', (SELECT count(*) FROM swap_day_views v WHERE v.swap_day_id = p_id)
  );
$$;
GRANT EXECUTE ON FUNCTION public.swap_day_live_stats(uuid) TO anon, authenticated;

-- 8. API roles can use the new tables
GRANT ALL ON public.school_accounts, public.swap_days, public.swap_day_members, public.swap_day_views TO anon, authenticated, service_role;
