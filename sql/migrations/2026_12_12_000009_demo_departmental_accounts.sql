-- Align the synthetic evaluation company with department-owned employee roles.
-- Payroll remains a separate ERP module, but its people belong to Finance.
-- This migration only touches the Kumul Trade & Logistics evaluation tenant.
BEGIN;

-- Retire the two mixed-department profiles so no one can sign in with them.
UPDATE public.company_user cu
   SET is_active=FALSE
  FROM public.users u, public.companies c
 WHERE cu.user_id=u.id AND cu.company_id=c.id
   AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE
   AND lower(u.email) IN ('payroll.finance@anerp.test','sales.finance@anerp.test');

UPDATE public.users
   SET is_active=FALSE
 WHERE lower(email) IN ('payroll.finance@anerp.test','sales.finance@anerp.test');

UPDATE public.employees e
   SET status='inactive'
  FROM public.companies c
 WHERE e.company_id=c.id AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE
   AND lower(coalesce(e.email,'')) IN ('payroll.finance@anerp.test','sales.finance@anerp.test');

DELETE FROM public.demo_role_action_permissions
 WHERE role_code IN ('payroll_finance_liaison','sales_finance_liaison');

-- Existing payroll employees are part of Finance, while the Payroll module
-- and payroll_hod/payroll_manager/payroll_staff permissions remain distinct.
UPDATE public.employees e
   SET department='Finance'
  FROM public.companies c
 WHERE e.company_id=c.id AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE
   AND lower(coalesce(e.email,'')) IN (
     'payroll.hod@anerp.test','payroll.manager@anerp.test','payroll.staff@anerp.test'
   );

WITH staff(email,display_name,role_code,employee_number,department,position) AS (
  VALUES
    ('finance.manager.ar@anerp.test','Peter Nali','finance_manager_ar','EVAL-FIN-004','Finance','Finance Manager - Accounts Receivable'),
    ('it.hod@anerp.test','Samuel Toma','it_hod','EVAL-IT-001','Information Technology','IT HOD'),
    ('it.manager@anerp.test','Anna Wali','it_manager','EVAL-IT-002','Information Technology','IT Manager'),
    ('it.staff@anerp.test','Mark Palia','it_staff','EVAL-IT-003','Information Technology','IT Support Officer'),
    ('audit.hod@anerp.test','Grace Wama','audit_hod','EVAL-AUD-001','Audit','Audit HOD'),
    ('audit.manager@anerp.test','Simon Gari','audit_manager','EVAL-AUD-002','Audit','Audit Manager'),
    ('audit.staff@anerp.test','Helen Moka','audit_staff','EVAL-AUD-003','Audit','Audit Officer'),
    ('marketing.hod@anerp.test','Paula Duma','marketing_hod','EVAL-MKT-001','Marketing','Marketing HOD'),
    ('marketing.manager@anerp.test','Kevin Kila','marketing_manager','EVAL-MKT-002','Marketing','Marketing Manager'),
    ('marketing.staff@anerp.test','Rita Beni','marketing_staff','EVAL-MKT-003','Marketing','Marketing Officer'),
    ('retail.hod@anerp.test','John Wari','retail_hod','EVAL-RTL-001','Retail','Retail HOD'),
    ('retail.manager@anerp.test','Martha Pala','retail_manager','EVAL-RTL-002','Retail','Retail Manager'),
    ('retail.staff@anerp.test','Peter Saki','retail_staff','EVAL-RTL-003','Retail','Retail Sales Assistant'),
    ('logistics.hod@anerp.test','Daniel Kora','logistics_hod','EVAL-LOG-001','Logistics & Warehouse','Logistics HOD'),
    ('inventory.manager@anerp.test','Mary Kila','logistics_manager','EVAL-LOG-002','Logistics & Warehouse','Logistics Manager'),
    ('warehouse.staff@anerp.test','Alice Wopa','logistics_staff','EVAL-LOG-003','Logistics & Warehouse','Logistics Staff')
),
upserted_users AS (
  INSERT INTO public.users(name,email,password_hash,is_active)
  SELECT s.display_name,s.email,
         'pbkdf2$310000$anerpDemoEval2026salt$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c',
         TRUE
    FROM staff s
  ON CONFLICT(email) DO UPDATE
    SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,is_active=TRUE
  RETURNING id,email
),
staff_rows AS (
  SELECT s.*,u.id AS user_id
    FROM staff s JOIN upserted_users u ON lower(u.email)=lower(s.email)
)
INSERT INTO public.company_user(company_id,user_id,branch_id,role_code,is_active,access_expires_at)
SELECT c.id,s.user_id,NULL,s.role_code,TRUE,now()+interval '365 days'
  FROM staff_rows s CROSS JOIN public.companies c
 WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
ON CONFLICT(company_id,user_id) DO UPDATE
  SET branch_id=EXCLUDED.branch_id,role_code=EXCLUDED.role_code,is_active=TRUE,
      access_expires_at=EXCLUDED.access_expires_at;

WITH staff(email,display_name,employee_number,department,position) AS (
  VALUES
    ('finance.manager.ar@anerp.test','Peter Nali','EVAL-FIN-004','Finance','Finance Manager - Accounts Receivable'),
    ('it.hod@anerp.test','Samuel Toma','EVAL-IT-001','Information Technology','IT HOD'),
    ('it.manager@anerp.test','Anna Wali','EVAL-IT-002','Information Technology','IT Manager'),
    ('it.staff@anerp.test','Mark Palia','EVAL-IT-003','Information Technology','IT Support Officer'),
    ('audit.hod@anerp.test','Grace Wama','EVAL-AUD-001','Audit','Audit HOD'),
    ('audit.manager@anerp.test','Simon Gari','EVAL-AUD-002','Audit','Audit Manager'),
    ('audit.staff@anerp.test','Helen Moka','EVAL-AUD-003','Audit','Audit Officer'),
    ('marketing.hod@anerp.test','Paula Duma','EVAL-MKT-001','Marketing','Marketing HOD'),
    ('marketing.manager@anerp.test','Kevin Kila','EVAL-MKT-002','Marketing','Marketing Manager'),
    ('marketing.staff@anerp.test','Rita Beni','EVAL-MKT-003','Marketing','Marketing Officer'),
    ('retail.hod@anerp.test','John Wari','EVAL-RTL-001','Retail','Retail HOD'),
    ('retail.manager@anerp.test','Martha Pala','EVAL-RTL-002','Retail','Retail Manager'),
    ('retail.staff@anerp.test','Peter Saki','EVAL-RTL-003','Retail','Retail Sales Assistant'),
    ('logistics.hod@anerp.test','Daniel Kora','EVAL-LOG-001','Logistics & Warehouse','Logistics HOD'),
    ('inventory.manager@anerp.test','Mary Kila','EVAL-LOG-002','Logistics & Warehouse','Logistics Manager'),
    ('warehouse.staff@anerp.test','Alice Wopa','EVAL-LOG-003','Logistics & Warehouse','Logistics Staff')
)
INSERT INTO public.employees(company_id,branch_id,employee_number,first_name,last_name,email,department,position,status)
SELECT c.id,NULL,s.employee_number,split_part(s.display_name,' ',1),
       substr(s.display_name,length(split_part(s.display_name,' ',1))+2),
       s.email,s.department,s.position,'active'
  FROM staff s CROSS JOIN public.companies c
 WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
ON CONFLICT(company_id,employee_number) DO UPDATE
  SET branch_id=EXCLUDED.branch_id,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,
      email=EXCLUDED.email,department=EXCLUDED.department,position=EXCLUDED.position,status='active';

-- Existing demo role/action enforcement remains separate from the OVA CRUD
-- matrix. These allow only the action types intended for each evaluation role.
INSERT INTO public.demo_role_action_permissions(role_code,permission_code) VALUES
  ('sales_hod','sales.approve'),('sales_hod','approval.manage.sales'),
  ('retail_hod','sales.approve'),('retail_hod','approval.manage.sales'),
  ('retail_manager','sales.create'),('retail_manager','sales.fulfill'),
  ('retail_staff','sales.create'),('retail_staff','sales.fulfill'),
  ('marketing_hod','merchandising.create'),('marketing_hod','merchandising.manage'),
  ('marketing_hod','merchandising.approve'),('marketing_hod','approval.manage.merchandising'),
  ('marketing_manager','merchandising.create'),('marketing_manager','merchandising.manage'),
  ('marketing_staff','merchandising.create'),
  ('logistics_hod','inventory.manage'),('logistics_hod','inventory.adjust.approve'),
  ('logistics_hod','inventory.receive'),('logistics_hod','inventory.transfer'),
  ('logistics_manager','inventory.manage'),('logistics_manager','inventory.receive'),
  ('logistics_manager','inventory.transfer'),('logistics_staff','inventory.receive')
ON CONFLICT DO NOTHING;

COMMIT;
