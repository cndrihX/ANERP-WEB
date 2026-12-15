-- ANERP company-wide OVA subscription pricing and licence-issue audit permission.
-- Prices are PGK per company subscription term (not per user, branch or warehouse).
-- PayPal-specific prices remain unset until the supported payment gateway and
-- currency conversion are configured and verified.

UPDATE public.license_plans
   SET price = CASE code
         WHEN 'ova_quarterly' THEN 1499.00
         WHEN 'ova_half_year' THEN 2850.00
         WHEN 'ova_annual' THEN 5400.00
         ELSE price
       END,
       currency = 'PGK',
       updated_at = NOW()
 WHERE active = TRUE
   AND code IN ('ova_quarterly', 'ova_half_year', 'ova_annual');

DO $$
DECLARE configured_count integer;
BEGIN
  SELECT COUNT(*)::integer
    INTO configured_count
    FROM public.license_plans
   WHERE active = TRUE
     AND code IN ('ova_quarterly', 'ova_half_year', 'ova_annual')
     AND price IS NOT NULL
     AND currency = 'PGK';

  IF configured_count <> 3 THEN
    RAISE EXCEPTION 'Expected all three active ANERP OVA subscription plans to have PGK prices; found %.', configured_count;
  END IF;
END
$$;

-- The licence-issuance transaction writes a platform audit event. The
-- application role already has INSERT on platform_audit_log, so it also
-- requires USAGE on the serial id sequence used by that table.
GRANT USAGE, SELECT ON SEQUENCE public.platform_audit_log_id_seq TO anerp_web_runtime;
