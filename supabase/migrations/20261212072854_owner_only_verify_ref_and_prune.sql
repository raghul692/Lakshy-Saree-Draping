-- R-006: Restrict verify_booking_ref_exists(p_ref) to verified owners only
-- R-002: Prune expired transient security records (OTP codes >7d, rate limits >7d, 2FA/webhook >30d)

CREATE OR REPLACE FUNCTION public.verify_booking_ref_exists(p_ref text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_ref text := upper(trim(coalesce(p_ref, '')));
BEGIN
  IF NOT public.is_verified_owner() THEN
    RETURN false;
  END IF;
  IF v_ref = '' THEN
    RETURN false;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.bookings b WHERE upper(b.ref) = v_ref
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_booking_ref_exists(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.verify_booking_ref_exists(text) TO authenticated, service_role;

SELECT public.prune_expired_security_records();
