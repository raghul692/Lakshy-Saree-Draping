-- 1. Admin Allowlist & 2FA Verification Tables
CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  email text PRIMARY KEY,
  display_name text NOT NULL DEFAULT 'Studio Admin',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;

INSERT INTO public.admin_allowlist (email, display_name)
VALUES ('admin@lakshysareedraping.com', 'Mrs. Poonguzhali')
ON CONFLICT (email) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.admin_otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id uuid NOT NULL,
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  resend_count integer NOT NULL DEFAULT 0,
  locked_until timestamptz,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_admin_otp_lookup ON public.admin_otp_codes (user_id, session_id, created_at DESC);
ALTER TABLE public.admin_otp_codes ENABLE ROW LEVEL SECURITY;
-- Zero client policies on admin_otp_codes: accessed strictly by service_role in Edge Functions

CREATE TABLE IF NOT EXISTS public.admin_2fa_sessions (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  method text NOT NULL DEFAULT 'email_otp',
  verified_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE INDEX IF NOT EXISTS idx_admin_2fa_user ON public.admin_2fa_sessions (user_id, expires_at DESC);
ALTER TABLE public.admin_2fa_sessions ENABLE ROW LEVEL SECURITY;
-- Read-only visibility of own 2FA record for authenticated user; writes handled strictly by Edge Function service_role
DROP POLICY IF EXISTS "User can read own 2FA status" ON public.admin_2fa_sessions;
CREATE POLICY "User can read own 2FA status"
  ON public.admin_2fa_sessions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Strict 2FA-aware Admin Guard Function
CREATE OR REPLACE FUNCTION public.is_verified_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    auth.role() = 'authenticated'
    AND EXISTS (
      SELECT 1 FROM public.admin_allowlist a
      WHERE lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    )
    AND (
      coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      OR EXISTS (
        SELECT 1 FROM public.admin_2fa_sessions s
        WHERE s.user_id = auth.uid()
          AND s.session_id::text = coalesce(auth.jwt() ->> 'session_id', '')
          AND s.expires_at > now()
          AND s.revoked_at IS NULL
          AND s.last_activity_at > now() - interval '35 minutes'
      )
    );
$$;

DROP POLICY IF EXISTS "Verified admin reads allowlist" ON public.admin_allowlist;
CREATE POLICY "Verified admin reads allowlist"
  ON public.admin_allowlist FOR SELECT
  TO authenticated
  USING (public.is_verified_admin());

-- 3. Operational & Configuration Tables
CREATE TABLE IF NOT EXISTS public.site_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  pre_pleating_rate integer NOT NULL DEFAULT 350,
  bridal_draping_rate integer NOT NULL DEFAULT 3500,
  additional_drape_rate integer NOT NULL DEFAULT 1200,
  heavy_zari_addon integer NOT NULL DEFAULT 100,
  madisar_addon integer NOT NULL DEFAULT 500,
  express_pre_pleating_fee integer NOT NULL DEFAULT 150,
  express_draping_fee integer NOT NULL DEFAULT 1000,
  discount_tier_5_pct integer NOT NULL DEFAULT 10,
  discount_tier_10_pct integer NOT NULL DEFAULT 15,
  daily_max_bookings integer NOT NULL DEFAULT 3,
  studio_whatsapp text NOT NULL DEFAULT '918946092718',
  studio_phone text NOT NULL DEFAULT '8946092718',
  contact_email text NOT NULL DEFAULT 'raghulraja2006@gmail.com',
  studio_address text NOT NULL DEFAULT 'Madurantakam, Chengalpattu District, Tamil Nadu (By Appointment)',
  working_hours text NOT NULL DEFAULT '9:00 AM – 6:00 PM IST',
  maintenance_banner_enabled boolean NOT NULL DEFAULT false,
  maintenance_banner_text text NOT NULL DEFAULT '',
  pause_new_bookings boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO public.site_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public can read site_settings" ON public.site_settings;
CREATE POLICY "Public can read site_settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Verified admin manages site_settings" ON public.site_settings;
CREATE POLICY "Verified admin manages site_settings"
  ON public.site_settings FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

CREATE TABLE IF NOT EXISTS public.blocked_dates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  block_date date NOT NULL,
  time_slot text NOT NULL DEFAULT 'ALL_DAY',
  max_capacity integer,
  reason text NOT NULL DEFAULT 'Fully booked / Studio unavailable',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (block_date, time_slot)
);
ALTER TABLE public.blocked_dates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can read blocked_dates" ON public.blocked_dates;
CREATE POLICY "Public can read blocked_dates"
  ON public.blocked_dates FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Verified admin manages blocked_dates" ON public.blocked_dates;
CREATE POLICY "Verified admin manages blocked_dates"
  ON public.blocked_dates FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id),
  actor_email text NOT NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  summary text NOT NULL,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.admin_audit_logs (created_at DESC);
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Verified admin reads audit logs" ON public.admin_audit_logs;
CREATE POLICY "Verified admin reads audit logs"
  ON public.admin_audit_logs FOR SELECT
  TO authenticated
  USING (public.is_verified_admin());

DROP POLICY IF EXISTS "Verified admin inserts audit logs" ON public.admin_audit_logs;
CREATE POLICY "Verified admin inserts audit logs"
  ON public.admin_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_verified_admin());
-- Zero UPDATE/DELETE policies -> immutable ledger

CREATE TABLE IF NOT EXISTS public.notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL DEFAULT 'new_booking',
  booking_ref text,
  recipient_email text DEFAULT '',
  channel text NOT NULL DEFAULT 'email',
  status text NOT NULL DEFAULT 'pending',
  error_message text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created ON public.notification_logs (created_at DESC);
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Verified admin manages notification logs" ON public.notification_logs;
CREATE POLICY "Verified admin manages notification logs"
  ON public.notification_logs FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- 4. Alter Existing Tables
ALTER TABLE public.bookings
  ADD COLUMN IF NOT EXISTS balance_due integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'website',
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE OR REPLACE FUNCTION public.sync_booking_computed_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_quoted_str text;
  v_adv_str text;
  v_quoted integer := 0;
  v_adv integer := 0;
BEGIN
  v_quoted_str := nullif(regexp_replace(coalesce(NEW.quoted_amount, ''), '[^0-9]', '', 'g'), '');
  v_adv_str := nullif(regexp_replace(coalesce(NEW.advance_amount, ''), '[^0-9]', '', 'g'), '');
  IF v_quoted_str IS NOT NULL AND length(v_quoted_str) <= 9 THEN
    v_quoted := v_quoted_str::integer;
  END IF;
  IF v_adv_str IS NOT NULL AND length(v_adv_str) <= 9 THEN
    v_adv := v_adv_str::integer;
  END IF;
  NEW.balance_due := greatest(0, v_quoted - v_adv);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_booking_computed ON public.bookings;
CREATE TRIGGER trg_sync_booking_computed
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_booking_computed_fields();

ALTER TABLE public.reviews
  ADD COLUMN IF NOT EXISTS owner_reply text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS owner_replied_at timestamptz,
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

ALTER TABLE public.gallery_items
  ADD COLUMN IF NOT EXISTS storage_path text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;

ALTER TABLE public.seasonal_offers
  ADD COLUMN IF NOT EXISTS starts_at date,
  ADD COLUMN IF NOT EXISTS ends_at date;

-- 5. Tighten RLS Policies Across All Existing Tables & Storage
-- bookings
DROP POLICY IF EXISTS "Authenticated admin can delete bookings" ON public.bookings;
DROP POLICY IF EXISTS "Authenticated admin can read bookings" ON public.bookings;
DROP POLICY IF EXISTS "Authenticated admin can update bookings" ON public.bookings;
DROP POLICY IF EXISTS "Public can insert bookings" ON public.bookings;

CREATE POLICY "Public can insert website bookings"
  ON public.bookings FOR INSERT
  TO anon, authenticated
  WITH CHECK (source = 'website' OR public.is_verified_admin());

CREATE POLICY "Verified admin reads bookings"
  ON public.bookings FOR SELECT
  TO authenticated
  USING (public.is_verified_admin());

CREATE POLICY "Verified admin updates bookings"
  ON public.bookings FOR UPDATE
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

CREATE POLICY "Verified admin deletes bookings"
  ON public.bookings FOR DELETE
  TO authenticated
  USING (public.is_verified_admin());

-- reviews
DROP POLICY IF EXISTS "Authenticated admin can delete reviews" ON public.reviews;
DROP POLICY IF EXISTS "Authenticated admin can read all reviews" ON public.reviews;
DROP POLICY IF EXISTS "Authenticated admin can update reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public can insert reviews" ON public.reviews;
DROP POLICY IF EXISTS "Public can read visible reviews" ON public.reviews;

CREATE POLICY "Public can read visible reviews"
  ON public.reviews FOR SELECT
  TO anon, authenticated
  USING (is_hidden = false OR public.is_verified_admin());

CREATE POLICY "Public can insert reviews"
  ON public.reviews FOR INSERT
  TO anon, authenticated
  WITH CHECK (is_hidden = false AND is_featured = false AND coalesce(owner_reply, '') = '');

CREATE POLICY "Verified admin updates reviews"
  ON public.reviews FOR UPDATE
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

CREATE POLICY "Verified admin deletes reviews"
  ON public.reviews FOR DELETE
  TO authenticated
  USING (public.is_verified_admin());

-- gallery_items
DROP POLICY IF EXISTS "Admin full access gallery items" ON public.gallery_items;
DROP POLICY IF EXISTS "Public can read published gallery items" ON public.gallery_items;

CREATE POLICY "Public reads published gallery or admin reads all"
  ON public.gallery_items FOR SELECT
  TO anon, authenticated
  USING (is_published = true OR public.is_verified_admin());

CREATE POLICY "Verified admin manages gallery items"
  ON public.gallery_items FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- seasonal_offers
DROP POLICY IF EXISTS "Admin full access offers" ON public.seasonal_offers;
DROP POLICY IF EXISTS "Public can read active offers" ON public.seasonal_offers;

CREATE POLICY "Public reads active offers or admin reads all"
  ON public.seasonal_offers FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_verified_admin());

CREATE POLICY "Verified admin manages offers"
  ON public.seasonal_offers FOR ALL
  TO authenticated
  USING (public.is_verified_admin())
  WITH CHECK (public.is_verified_admin());

-- storage.objects (gallery-media)
DROP POLICY IF EXISTS "Admin delete gallery-media" ON storage.objects;
DROP POLICY IF EXISTS "Admin upload gallery-media" ON storage.objects;
DROP POLICY IF EXISTS "Public read gallery-media" ON storage.objects;

CREATE POLICY "Public read gallery-media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'gallery-media');

CREATE POLICY "Verified admin inserts gallery-media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'gallery-media' AND public.is_verified_admin());

CREATE POLICY "Verified admin updates gallery-media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'gallery-media' AND public.is_verified_admin())
  WITH CHECK (bucket_id = 'gallery-media' AND public.is_verified_admin());

CREATE POLICY "Verified admin deletes gallery-media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'gallery-media' AND public.is_verified_admin());

-- 6. Public Availability, Booking Verification & Upgraded Track RPCs
CREATE OR REPLACE FUNCTION public.get_public_date_availability(p_date date)
RETURNS TABLE (
  check_date date,
  booked_count integer,
  max_capacity integer,
  is_blocked boolean,
  blocked_slots text[],
  block_reason text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_default_cap integer := 3;
  v_booked integer := 0;
  v_all_day boolean := false;
  v_override_cap integer;
  v_slots text[];
  v_reason text := '';
BEGIN
  IF p_date IS NULL THEN
    RETURN;
  END IF;

  SELECT daily_max_bookings INTO v_default_cap FROM public.site_settings WHERE id = 1;
  v_default_cap := coalesce(v_default_cap, 3);

  SELECT count(*)::integer INTO v_booked
  FROM public.bookings b
  WHERE b.archived = false
    AND b.status NOT IN ('Cancelled', 'Rejected')
    AND b.date = to_char(p_date, 'YYYY-MM-DD');

  SELECT
    bool_or(bd.time_slot = 'ALL_DAY'),
    max(bd.max_capacity),
    coalesce(array_agg(bd.time_slot) FILTER (WHERE bd.time_slot <> 'ALL_DAY'), ARRAY[]::text[]),
    coalesce(max(bd.reason), '')
  INTO v_all_day, v_override_cap, v_slots, v_reason
  FROM public.blocked_dates bd
  WHERE bd.block_date = p_date;

  max_capacity := coalesce(v_override_cap, v_default_cap);
  is_blocked := coalesce(v_all_day, false) OR (v_booked >= max_capacity);
  IF is_blocked AND coalesce(v_reason, '') = '' THEN
    v_reason := 'This date has reached full booking capacity.';
  END IF;

  check_date := p_date;
  booked_count := v_booked;
  blocked_slots := coalesce(v_slots, ARRAY[]::text[]);
  block_reason := v_reason;
  RETURN NEXT;
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_booking_ref_exists(p_ref text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ref text := upper(trim(coalesce(p_ref, '')));
BEGIN
  IF v_ref = '' THEN
    RETURN false;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.bookings b WHERE upper(b.ref) = v_ref
  );
END;
$$;

DROP FUNCTION IF EXISTS public.track_booking_status(text, text);
CREATE OR REPLACE FUNCTION public.track_booking_status(p_ref text, p_phone text)
RETURNS TABLE (
  ref text,
  service text,
  service_mode text,
  requested_date text,
  time_slot text,
  qty_label text,
  status text,
  payment_status text,
  quoted_amount text,
  advance_amount text,
  balance_due integer,
  submitted_at text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_ref text := upper(trim(coalesce(p_ref, '')));
  v_digits text := right(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), 10);
BEGIN
  IF v_ref = '' OR length(v_digits) < 7 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    b.ref, b.service, b.service_mode, b.date AS requested_date, b.time AS time_slot,
    b.qty_label, b.status, b.payment_status, b.quoted_amount, b.advance_amount,
    b.balance_due, b.submitted_at
  FROM public.bookings b
  WHERE upper(b.ref) = v_ref
    AND right(regexp_replace(b.phone, '[^0-9]', '', 'g'), 10) = v_digits
  LIMIT 1;
END;
$$;

-- Enable Realtime on operational tables cleanly
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['site_settings', 'blocked_dates', 'notification_logs', 'gallery_items', 'seasonal_offers', 'bookings'] LOOP
    BEGIN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END LOOP;
END $$;
