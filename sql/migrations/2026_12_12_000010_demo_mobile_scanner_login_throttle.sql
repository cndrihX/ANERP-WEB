CREATE TABLE IF NOT EXISTS public.demo_mobile_scanner_login_attempts (
  throttle_key CHAR(64) PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS demo_mobile_scanner_login_attempts_updated_idx
  ON public.demo_mobile_scanner_login_attempts(updated_at);

COMMENT ON TABLE public.demo_mobile_scanner_login_attempts IS
  'Hashed, short-lived rate-limit counters for synthetic demo mobile scanner login. Contains no raw email or IP address.';
