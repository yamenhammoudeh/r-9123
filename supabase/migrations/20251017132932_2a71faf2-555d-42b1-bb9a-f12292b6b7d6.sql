-- Phase 1: Core Infrastructure for Contact Import & Friend Invitation System

-- 1. Extend profiles table with age verification fields
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS date_of_birth DATE,
ADD COLUMN IF NOT EXISTS age_verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS parent_consent_verified BOOLEAN DEFAULT FALSE;

-- 2. Contact imports tracking table
CREATE TABLE public.contact_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'manual')),
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'in_progress', 'done', 'failed')),
  total_fetched INTEGER DEFAULT 0,
  total_matched INTEGER DEFAULT 0,
  requested_scopes JSONB,
  consent_version TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  error_message TEXT
);

CREATE INDEX idx_contact_imports_user_id ON public.contact_imports(user_id);
CREATE INDEX idx_contact_imports_status ON public.contact_imports(status);

-- 3. Raw contacts storage (hashed for privacy)
CREATE TABLE public.contacts_raw (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id UUID NOT NULL REFERENCES public.contact_imports(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  external_contact_id TEXT,
  display_name TEXT,
  email TEXT,
  phone TEXT,
  source_provider TEXT NOT NULL,
  hashed_email TEXT,
  hashed_phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_contacts_hashed_email ON public.contacts_raw(hashed_email) WHERE hashed_email IS NOT NULL;
CREATE INDEX idx_contacts_hashed_phone ON public.contacts_raw(hashed_phone) WHERE hashed_phone IS NOT NULL;
CREATE INDEX idx_contacts_user_provider ON public.contacts_raw(user_id, source_provider);

-- 4. Friend matches from contact imports
CREATE TABLE public.friend_matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  matched_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  match_type TEXT NOT NULL CHECK (match_type IN ('email', 'phone', 'referral')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confidence_score NUMERIC(3,2) DEFAULT 1.0,
  UNIQUE(user_id, matched_user_id, match_type)
);

CREATE INDEX idx_friend_matches_user_id ON public.friend_matches(user_id);

-- 5. Invitations tracking
CREATE TABLE public.invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inviter_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'sharelink')),
  recipient_email TEXT,
  recipient_phone TEXT,
  invite_message TEXT NOT NULL,
  invite_token TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'queued', 'sent', 'delivered', 'bounced', 'declined', 'accepted')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sent_at TIMESTAMPTZ,
  accepted_user_id UUID REFERENCES auth.users(id),
  accepted_at TIMESTAMPTZ
);

CREATE INDEX idx_invites_inviter_status ON public.invites(inviter_id, status);
CREATE INDEX idx_invites_token ON public.invites(invite_token);

-- 6. GDPR consent tracking
CREATE TABLE public.consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL CHECK (purpose IN ('contact_import', 'send_invites', 'data_processing')),
  scope TEXT NOT NULL,
  legal_basis TEXT NOT NULL DEFAULT 'consent',
  parent_verified BOOLEAN DEFAULT FALSE,
  version TEXT NOT NULL,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  withdrawn_at TIMESTAMPTZ,
  ip_address INET,
  user_agent TEXT
);

CREATE INDEX idx_consents_user_purpose ON public.consents(user_id, purpose);
CREATE INDEX idx_consents_active ON public.consents(user_id, purpose) WHERE withdrawn_at IS NULL;

-- 7. Abuse reports
CREATE TABLE public.abuse_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES auth.users(id),
  invite_id UUID REFERENCES public.invites(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES auth.users(id)
);

CREATE INDEX idx_abuse_reports_resolved ON public.abuse_reports(resolved_at) WHERE resolved_at IS NULL;

-- 8. Rate limiting for invites
CREATE TABLE public.invite_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period TEXT NOT NULL CHECK (period IN ('daily', 'monthly')),
  limit_count INTEGER NOT NULL,
  used_count INTEGER DEFAULT 0,
  reset_at TIMESTAMPTZ NOT NULL,
  UNIQUE(user_id, period)
);

CREATE INDEX idx_rate_limits_user_period ON public.invite_rate_limits(user_id, period);

-- RLS Policies

-- contact_imports
ALTER TABLE public.contact_imports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own imports"
ON public.contact_imports FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create imports"
ON public.contact_imports FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own imports"
ON public.contact_imports FOR UPDATE
USING (auth.uid() = user_id);

-- contacts_raw
ALTER TABLE public.contacts_raw ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own contacts"
ON public.contacts_raw FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own contacts"
ON public.contacts_raw FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own contacts"
ON public.contacts_raw FOR DELETE
USING (auth.uid() = user_id);

-- friend_matches
ALTER TABLE public.friend_matches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own matches"
ON public.friend_matches FOR SELECT
USING (auth.uid() = user_id OR auth.uid() = matched_user_id);

CREATE POLICY "Users can create matches"
ON public.friend_matches FOR INSERT
WITH CHECK (auth.uid() = user_id);

-- invites
ALTER TABLE public.invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own invites"
ON public.invites FOR SELECT
USING (auth.uid() = inviter_id);

CREATE POLICY "Users can create invites"
ON public.invites FOR INSERT
WITH CHECK (auth.uid() = inviter_id);

CREATE POLICY "Users can update own invites"
ON public.invites FOR UPDATE
USING (auth.uid() = inviter_id);

-- consents
ALTER TABLE public.consents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own consents"
ON public.consents FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create consents"
ON public.consents FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own consents"
ON public.consents FOR UPDATE
USING (auth.uid() = user_id);

-- abuse_reports
ALTER TABLE public.abuse_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own reports"
ON public.abuse_reports FOR SELECT
USING (auth.uid() = reporter_id OR has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can create reports"
ON public.abuse_reports FOR INSERT
WITH CHECK (auth.uid() = reporter_id);

CREATE POLICY "Admins can update reports"
ON public.abuse_reports FOR UPDATE
USING (has_role(auth.uid(), 'admin'));

-- invite_rate_limits
ALTER TABLE public.invite_rate_limits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own rate limits"
ON public.invite_rate_limits FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can manage own rate limits"
ON public.invite_rate_limits FOR ALL
USING (auth.uid() = user_id);