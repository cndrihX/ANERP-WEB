-- Mobile bearer authentication for the isolated Kumul Trade evaluation scanner.
BEGIN;
ALTER TABLE public.demo_scanner_test_scans
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS demo_scanner_test_scans_idempotency_uidx
  ON public.demo_scanner_test_scans(company_id, scanned_by, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
COMMIT;
