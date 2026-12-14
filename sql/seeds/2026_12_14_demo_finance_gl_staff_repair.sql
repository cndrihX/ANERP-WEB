-- Idempotently restore the Finance GL Staff evaluation login if the staff seed
-- was applied before this test account was provisioned.
-- Uses the existing read-only evaluation administrator's published password hash,
-- so the account shares the documented ANERP-Eval-2026! evaluation password.
-- Scoped strictly to the isolated Kumul Trade & Logistics demo tenant.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.companies
     WHERE slug = 'kumul-trade-demo'
       AND is_demo = TRUE
       AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Active Kumul Trade demo company is required before restoring Finance GL Staff.';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.users
     WHERE lower(email) = 'evaluation.admin@anerp.test'
       AND is_active = TRUE
  ) THEN
    RAISE EXCEPTION 'Active evaluation administrator is required as the password-hash source.';
  END IF;
END
$$;

WITH admin_credentials AS (
  SELECT password_hash
    FROM public.users
   WHERE lower(email) = 'evaluation.admin@anerp.test'
     AND is_active = TRUE
   LIMIT 1
),
demo_company AS (
  SELECT id
    FROM public.companies
   WHERE slug = 'kumul-trade-demo'
     AND is_demo = TRUE
     AND is_active = TRUE
),
finance_user AS (
  INSERT INTO public.users(name, email, password_hash, is_active)
  SELECT
    'Brian Nali',
    'finance.gl.staff@anerp.test',
    admin_credentials.password_hash,
    TRUE
  FROM admin_credentials
  ON CONFLICT(email) DO UPDATE
    SET name = EXCLUDED.name,
        password_hash = EXCLUDED.password_hash,
        is_active = TRUE
  RETURNING id
),
finance_membership AS (
  INSERT INTO public.company_user(
    company_id, user_id, branch_id, role_code, is_active, access_expires_at
  )
  SELECT
    demo_company.id,
    finance_user.id,
    NULL,
    'finance_gl_staff',
    TRUE,
    now() + interval '365 days'
  FROM demo_company
  CROSS JOIN finance_user
  ON CONFLICT(company_id, user_id) DO UPDATE
    SET branch_id = NULL,
        role_code = 'finance_gl_staff',
        is_active = TRUE,
        access_expires_at = EXCLUDED.access_expires_at
  RETURNING user_id
),
finance_employee AS (
  INSERT INTO public.employees(
    company_id, branch_id, employee_number, first_name, last_name,
    email, department, position, status
  )
  SELECT
    demo_company.id,
    NULL,
    'EVAL-FIN-007',
    'Brian',
    'Nali',
    'finance.gl.staff@anerp.test',
    'Finance',
    'General Ledger Staff',
    'active'
  FROM demo_company
  ON CONFLICT(company_id, employee_number) DO UPDATE
    SET branch_id = NULL,
        first_name = EXCLUDED.first_name,
        last_name = EXCLUDED.last_name,
        email = EXCLUDED.email,
        department = EXCLUDED.department,
        position = EXCLUDED.position,
        status = 'active'
  RETURNING id
)
SELECT
  finance_user.id AS user_id,
  finance_membership.user_id AS membership_user_id,
  finance_employee.id AS employee_id,
  'finance_gl_staff'::text AS role_code
FROM finance_user
JOIN finance_membership ON finance_membership.user_id = finance_user.id
CROSS JOIN finance_employee;

COMMIT;
