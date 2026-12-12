-- Synthetic staff and employee examples for the ANERP evaluation company.
-- All accounts share the published, evaluation-only password: ANERP-Eval-2026!
-- This seed is scoped to company slug kumul-trade-demo only.
BEGIN;

WITH staff(email,display_name,role_code,branch_id,employee_number,department,position) AS (
  VALUES
    ('finance.hod@anerp.test','Emma Kila','finance_hod',NULL,'EVAL-FIN-001','Finance','Finance HOD'),
    ('finance.manager.gl@anerp.test','Daniel Wari','finance_manager_gl',NULL,'EVAL-FIN-002','Finance','Finance Manager - General Ledger'),
    ('finance.manager.ap@anerp.test','Sarah Kome','finance_manager_ap',NULL,'EVAL-FIN-003','Finance','Finance Manager - Accounts Payable'),
    ('finance.manager.ar@anerp.test','Peter Nali','finance_manager_ar',NULL,'EVAL-FIN-004','Finance','Finance Manager - Accounts Receivable'),
    ('finance.accountant@anerp.test','Ruth Baining','accountant',NULL,'EVAL-FIN-005','Finance','Accountant'),
    ('payroll.hod@anerp.test','Jason Kopa','payroll_hod',NULL,'EVAL-FIN-006','Finance','Payroll HOD'),
    ('payroll.manager@anerp.test','Lina Iamo','payroll_manager',NULL,'EVAL-FIN-007','Finance','Payroll Manager'),
    ('payroll.staff@anerp.test','Michael Kila','payroll_staff',NULL,'EVAL-FIN-008','Finance','Payroll Officer'),
    ('sales.rsm@anerp.test','David Yama','sales_hod',NULL,'EVAL-SAL-001','Sales','Sales HOD / Regional Sales Manager'),
    ('sales.manager@anerp.test','Olivia Naru','sales_manager',NULL,'EVAL-SAL-002','Sales','Sales Manager'),
    ('sales.staff@anerp.test','Noah Kila','sales_staff',NULL,'EVAL-SAL-003','Sales','Sales Officer'),
    ('procurement.hod@anerp.test','Andrew Pai','procurement_hod',NULL,'EVAL-PRO-001','Procurement','Procurement HOD'),
    ('procurement.manager@anerp.test','Maria Tabi','procurement_manager',NULL,'EVAL-PRO-002','Procurement','Procurement Manager'),
    ('purchasing.staff@anerp.test','Isaac Wopa','purchasing_staff',NULL,'EVAL-PRO-003','Procurement','Purchasing Officer'),
    ('hr.hod@anerp.test','Janet Saki','hr_hod',NULL,'EVAL-HR-001','Human Resources','HR HOD'),
    ('hr.manager@anerp.test','Alice Yama','hr_manager',NULL,'EVAL-HR-002','Human Resources','HR Manager'),
    ('hr.staff@anerp.test','Joseph Kora','hr_staff',NULL,'EVAL-HR-003','Human Resources','HR Officer'),
    ('employee.selfservice@anerp.test','Leah Kopa','employee_self_service',NULL,'EVAL-HR-004','Human Resources','Employee Self-Service'),
    ('it.hod@anerp.test','Samuel Toma','it_hod',NULL,'EVAL-IT-001','Information Technology','IT HOD'),
    ('it.manager@anerp.test','Anna Wali','it_manager',NULL,'EVAL-IT-002','Information Technology','IT Manager'),
    ('it.staff@anerp.test','Mark Palia','it_staff',NULL,'EVAL-IT-003','Information Technology','IT Support Officer'),
    ('audit.hod@anerp.test','Grace Wama','audit_hod',NULL,'EVAL-AUD-001','Audit','Audit HOD'),
    ('audit.manager@anerp.test','Simon Gari','audit_manager',NULL,'EVAL-AUD-002','Audit','Audit Manager'),
    ('audit.staff@anerp.test','Helen Moka','audit_staff',NULL,'EVAL-AUD-003','Audit','Audit Officer'),
    ('marketing.hod@anerp.test','Paula Duma','marketing_hod',NULL,'EVAL-MKT-001','Marketing','Marketing HOD'),
    ('marketing.manager@anerp.test','Kevin Kila','marketing_manager',NULL,'EVAL-MKT-002','Marketing','Marketing Manager'),
    ('marketing.staff@anerp.test','Rita Beni','marketing_staff',NULL,'EVAL-MKT-003','Marketing','Marketing Officer'),
    ('retail.hod@anerp.test','John Wari','retail_hod',NULL,'EVAL-RTL-001','Retail','Retail HOD'),
    ('retail.manager@anerp.test','Martha Pala','retail_manager',NULL,'EVAL-RTL-002','Retail','Retail Manager'),
    ('retail.staff@anerp.test','Peter Saki','retail_staff',NULL,'EVAL-RTL-003','Retail','Retail Sales Assistant'),
    ('logistics.hod@anerp.test','Daniel Kora','logistics_hod',NULL,'EVAL-LOG-001','Logistics & Warehouse','Logistics HOD'),
    ('inventory.manager@anerp.test','Mary Kila','logistics_manager',NULL,'EVAL-LOG-002','Logistics & Warehouse','Logistics Manager'),
    ('warehouse.staff@anerp.test','Alice Wopa','logistics_staff',NULL,'EVAL-LOG-003','Logistics & Warehouse','Logistics Staff')
)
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
),
membership AS (
  INSERT INTO public.company_user(company_id,user_id,branch_id,role_code,is_active,access_expires_at)
  SELECT company.id,s.user_id,s.branch_id,s.role_code,TRUE,now()+interval '365 days'
    FROM staff_rows s
    CROSS JOIN public.companies company
   WHERE company.slug='kumul-trade-demo' AND company.is_demo=TRUE AND company.is_active=TRUE
  ON CONFLICT(company_id,user_id) DO UPDATE
    SET branch_id=EXCLUDED.branch_id,role_code=EXCLUDED.role_code,is_active=TRUE,
        access_expires_at=EXCLUDED.access_expires_at
  RETURNING user_id
)
INSERT INTO public.employees(company_id,branch_id,employee_number,first_name,last_name,email,department,position,status)
SELECT company.id,s.branch_id,s.employee_number,
       split_part(s.display_name,' ',1),
       substr(s.display_name,length(split_part(s.display_name,' ',1))+2),
       s.email,s.department,s.position,'active'
  FROM staff_rows s
  CROSS JOIN public.companies company
 WHERE company.slug='kumul-trade-demo' AND company.is_demo=TRUE AND company.is_active=TRUE
ON CONFLICT(company_id,employee_number) DO UPDATE
  SET branch_id=EXCLUDED.branch_id,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,
      email=EXCLUDED.email,department=EXCLUDED.department,position=EXCLUDED.position,status='active';

-- Starter records provide work for HOD and manager approvals on first sign-in.
WITH starter(module_key,submodule_key,reference,title,status,creator_email) AS (
  VALUES
    ('finance','journals','EV-FIN-99001','December month-end accrual journal','submitted','finance.manager.gl@anerp.test'),
    ('finance','bills','EV-FIN-99002','Lae office supplier bill review','draft','finance.manager.ap@anerp.test'),
    ('payroll','runs','EV-PAY-99001','Fortnightly payroll preparation - test run','submitted','payroll.staff@anerp.test'),
    ('sales','orders','EV-SAL-99001','Regional customer order review','submitted','sales.staff@anerp.test'),
    ('sales','orders','EV-SAL-99002','Port Moresby wholesale order draft','draft','sales.manager@anerp.test'),
    ('procurement','orders','EV-PRO-99001','Warehouse replenishment purchase order','submitted','purchasing.staff@anerp.test'),
    ('hr','leave','EV-HR-99001','Employee annual leave request','submitted','employee.selfservice@anerp.test'),
    ('inventory','counts','EV-INV-99001','Goroka cycle-count variance adjustment','submitted','warehouse.staff@anerp.test')
),
inserted AS (
  INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
  SELECT company.id,s.module_key,s.submodule_key,s.reference,s.title,s.status,
         jsonb_build_object('note','Preloaded synthetic evaluation example'),u.id
    FROM starter s JOIN public.users u ON lower(u.email)=lower(s.creator_email)
    CROSS JOIN public.companies company
   WHERE company.slug='kumul-trade-demo' AND company.is_demo=TRUE AND company.is_active=TRUE
  ON CONFLICT(company_id,reference) DO NOTHING
  RETURNING id,company_id,created_by,status
)
INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
SELECT i.company_id,i.id,i.created_by,'seeded',NULL,i.status,jsonb_build_object('source','evaluation seed')
FROM inserted i;

COMMIT;
