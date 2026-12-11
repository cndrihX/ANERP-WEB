-- Dedicated test-company administrator login. This role has broad visibility but no action permissions.
-- Evaluation-only password: ANERP-Eval-2026!
WITH admin_user AS (
  INSERT INTO public.users(name,email,password_hash,is_active)
  VALUES(
    'Test Company Administrator',
    'evaluation.admin@anerp.test',
    'pbkdf2$310000$YW5lcnBEZW1vRXZhbDIwMjZzYWx0$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c',
    TRUE
  )
  ON CONFLICT(email) DO UPDATE
    SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,is_active=TRUE
  RETURNING id
)
INSERT INTO public.company_user(company_id,user_id,branch_id,role_code,is_active,access_expires_at)
SELECT c.id,a.id,NULL,'evaluation_admin',TRUE,now()+interval '365 days'
  FROM admin_user a JOIN public.companies c ON c.slug='kumul-trade-demo' AND c.is_demo=TRUE
ON CONFLICT(company_id,user_id) DO UPDATE
  SET branch_id=NULL,role_code='evaluation_admin',is_active=TRUE,access_expires_at=EXCLUDED.access_expires_at;
