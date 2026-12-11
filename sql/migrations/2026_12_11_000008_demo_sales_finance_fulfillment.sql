-- Keep the SQL-backed evaluation action permissions aligned with the web role profile.
-- This only affects the synthetic evaluation workflow ledger.
BEGIN;

INSERT INTO public.demo_role_action_permissions (role_code, permission_code)
VALUES ('sales_finance_liaison', 'sales.fulfill')
ON CONFLICT DO NOTHING;

COMMIT;
