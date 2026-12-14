BEGIN;

CREATE TABLE IF NOT EXISTS public.commercial_blueprint_pricing (
  item_code varchar(100) PRIMARY KEY,
  description varchar(180) NOT NULL,
  unit_price numeric(14,2) NOT NULL CHECK (unit_price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  updated_by bigint REFERENCES public.platform_users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.commercial_blueprint_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_number varchar(60) NOT NULL UNIQUE,
  company_id uuid NOT NULL REFERENCES public.platform_companies(id) ON DELETE CASCADE,
  submitted_by_portal_user bigint REFERENCES public.portal_users(id) ON DELETE SET NULL,
  blueprint_code varchar(80) NOT NULL,
  blueprint_version integer NOT NULL DEFAULT 1 CHECK (blueprint_version > 0),
  industry varchar(60) NOT NULL,
  company_size varchar(20) NOT NULL CHECK (company_size IN ('small','medium','large')),
  blueprint_snapshot jsonb NOT NULL,
  graph_snapshot jsonb NOT NULL,
  enabled_modules jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(enabled_modules)='array'),
  max_users integer NOT NULL DEFAULT 1 CHECK (max_users BETWEEN 1 AND 100000),
  branch_count integer NOT NULL DEFAULT 1 CHECK (branch_count BETWEEN 1 AND 10000),
  warehouse_count integer NOT NULL DEFAULT 1 CHECK (warehouse_count BETWEEN 0 AND 10000),
  term_months integer NOT NULL DEFAULT 12 CHECK (term_months BETWEEN 1 AND 60),
  status varchar(24) NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted','approved','declined','paid')),
  currency char(3) NOT NULL DEFAULT 'PGK' CHECK (currency='PGK'),
  subtotal numeric(14,2),
  gst_rate numeric(7,4) NOT NULL DEFAULT 0.1000 CHECK (gst_rate=0.1000),
  gst_amount numeric(14,2),
  total_amount numeric(14,2),
  pricing_snapshot jsonb,
  review_notes text,
  reviewed_by bigint REFERENCES public.platform_users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  payment_provider varchar(16) CHECK (payment_provider IN ('eft','stripe')),
  payment_status varchar(24) NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','pending','pending_review','paid','rejected')),
  payment_reference varchar(120),
  bank_name varchar(120),
  remittance_date date,
  receipt_ciphertext bytea,
  receipt_mime varchar(80),
  receipt_filename varchar(180),
  receipt_sha256 char(64),
  stripe_checkout_session_id varchar(255),
  payment_verified_by bigint REFERENCES public.platform_users(id) ON DELETE SET NULL,
  payment_verified_at timestamptz,
  license_id uuid REFERENCES public.licenses(id) ON DELETE SET NULL,
  license_artifact jsonb,
  blueprint_manifest jsonb,
  artifacts_issued_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS commercial_blueprint_proposals_queue_idx
  ON public.commercial_blueprint_proposals(status,created_at DESC);
CREATE INDEX IF NOT EXISTS commercial_blueprint_proposals_company_idx
  ON public.commercial_blueprint_proposals(company_id,created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS commercial_blueprint_proposals_stripe_session_uq
  ON public.commercial_blueprint_proposals(stripe_checkout_session_id)
  WHERE stripe_checkout_session_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.commercial_payment_events (
  id bigserial PRIMARY KEY,
  proposal_id uuid NOT NULL REFERENCES public.commercial_blueprint_proposals(id) ON DELETE CASCADE,
  provider varchar(16) NOT NULL CHECK (provider IN ('eft','stripe')),
  provider_event_id varchar(255) NOT NULL,
  event_type varchar(120) NOT NULL,
  payload_sha256 char(64),
  processed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider,provider_event_id)
);

COMMENT ON TABLE public.commercial_blueprint_proposals IS
  'Customer-edited PNG industry blueprint proposals and immutable PGK/GST quote snapshots. This table belongs to the Vercel platform, never the client OVA database.';
COMMENT ON COLUMN public.commercial_blueprint_proposals.gst_rate IS
  'PNG GST rate captured at quote time, and commercial proposal billing uses 10%.';

COMMIT;
