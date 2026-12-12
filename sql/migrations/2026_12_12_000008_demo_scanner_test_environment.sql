-- Isolated barcode scanner simulation for the ANERP-WEB evaluation tenant only.
-- This never reads or writes live OVA inventory, stock counts or payment data.
BEGIN;

CREATE TABLE IF NOT EXISTS public.demo_scanner_settings (
  company_id BIGINT PRIMARY KEY REFERENCES public.companies(id) ON DELETE CASCADE,
  scanner_test_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  test_accounts_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  enabled_symbologies TEXT[] NOT NULL DEFAULT ARRAY['EAN-13','CODE-128']::TEXT[],
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.demo_scanner_test_items (
  id BIGSERIAL PRIMARY KEY,
  company_id BIGINT NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  barcode TEXT NOT NULL,
  symbology TEXT NOT NULL,
  expected_quantity NUMERIC(14,3) NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'each',
  UNIQUE(company_id, sku),
  UNIQUE(company_id, barcode)
);

CREATE TABLE IF NOT EXISTS public.demo_scanner_test_sessions (
  id BIGSERIAL PRIMARY KEY,
  company_id BIGINT NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  reference TEXT NOT NULL,
  warehouse_label TEXT NOT NULL DEFAULT 'Lae Demo Warehouse',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','cancelled')),
  created_by BIGINT NOT NULL REFERENCES public.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ,
  UNIQUE(company_id, reference)
);

CREATE TABLE IF NOT EXISTS public.demo_scanner_test_scans (
  id BIGSERIAL PRIMARY KEY,
  company_id BIGINT NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  session_id BIGINT NOT NULL REFERENCES public.demo_scanner_test_sessions(id) ON DELETE CASCADE,
  item_id BIGINT NOT NULL REFERENCES public.demo_scanner_test_items(id) ON DELETE CASCADE,
  barcode TEXT NOT NULL,
  quantity NUMERIC(14,3) NOT NULL CHECK (quantity > 0 AND quantity <= 100000),
  scanned_by BIGINT NOT NULL REFERENCES public.users(id),
  scanned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS demo_scanner_test_scans_session_idx
  ON public.demo_scanner_test_scans(company_id, session_id, scanned_at DESC);

INSERT INTO public.demo_scanner_settings(company_id,scanner_test_enabled,test_accounts_enabled,enabled_symbologies)
SELECT id,TRUE,TRUE,ARRAY['EAN-13','CODE-128','QR']::TEXT[]
FROM public.companies
WHERE slug='kumul-trade-demo' AND is_demo=TRUE AND is_active=TRUE
ON CONFLICT(company_id) DO UPDATE
SET scanner_test_enabled=TRUE,test_accounts_enabled=TRUE,
    enabled_symbologies=EXCLUDED.enabled_symbologies,updated_at=NOW();

INSERT INTO public.demo_scanner_test_items(company_id,sku,name,barcode,symbology,expected_quantity,unit)
SELECT c.id,v.sku,v.name,v.barcode,v.symbology,v.expected_quantity,v.unit
FROM public.companies c
CROSS JOIN (VALUES
 ('SCAN-001','PNG Rice 10kg','9300000000001','EAN-13',24::NUMERIC,'bag'),
 ('SCAN-002','Cooking Oil 5L','9300000000002','EAN-13',18::NUMERIC,'bottle'),
 ('SCAN-003','Tinned Fish 425g','9300000000003','EAN-13',72::NUMERIC,'can'),
 ('SCAN-004','Flour 5kg','9300000000004','EAN-13',30::NUMERIC,'bag'),
 ('SCAN-005','Bottled Water 1.5L','9300000000005','EAN-13',48::NUMERIC,'bottle'),
 ('SCAN-006','Laundry Powder 2kg','ANERP-SCAN-006','CODE-128',12::NUMERIC,'pack'),
 ('SCAN-007','Canned Corn 400g','ANERP-SCAN-007','CODE-128',36::NUMERIC,'can'),
 ('SCAN-008','Retail Test QR Item','ANERP-SCAN-QR-008','QR',6::NUMERIC,'each')
) AS v(sku,name,barcode,symbology,expected_quantity,unit)
WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
ON CONFLICT(company_id,sku) DO UPDATE
SET name=EXCLUDED.name,barcode=EXCLUDED.barcode,symbology=EXCLUDED.symbology,
    expected_quantity=EXCLUDED.expected_quantity,unit=EXCLUDED.unit;

COMMIT;
