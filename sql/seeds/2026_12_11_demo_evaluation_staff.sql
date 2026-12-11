-- Synthetic staff and employee examples for the ANERP evaluation company.
-- All accounts share the published, evaluation-only password: ANERP-Eval-2026!
-- This seed is scoped to company slug kumul-trade-demo only.
BEGIN;

WITH staff(email,display_name,role_code,branch_id,employee_number,department,position) AS (
  VALUES
    ('finance.hod@anerp.test','Emma Kila','finance_hod',1,'EVAL-FIN-001','Finance','Finance HOD'),
    ('finance.manager.gl@anerp.test','Daniel Wari','finance_manager_gl',1,'EVAL-FIN-002','Finance','Finance Manager - General Ledger'),
    ('finance.manager.ap@anerp.test','Sarah Kome','finance_manager_ap',1,'EVAL-FIN-003','Finance','Finance Manager - Accounts Payable'),
    ('finance.accountant@anerp.test','Peter Nali','accountant',1,'EVAL-FIN-004','Finance','Accountant'),
    ('payroll.hod@anerp.test','Ruth Baining','payroll_hod',1,'EVAL-PAY-001','Payroll','Payroll HOD'),
    ('payroll.manager@anerp.test','Jason Kopa','payroll_manager',1,'EVAL-PAY-002','Payroll','Payroll Manager'),
    ('payroll.staff@anerp.test','Lina Iamo','payroll_staff',1,'EVAL-PAY-003','Payroll','Payroll Officer'),
    ('payroll.finance@anerp.test','Michael Kila','payroll_finance_liaison',1,'EVAL-PAY-004','Payroll','Payroll & Finance Liaison'),
    ('sales.rsm@anerp.test','David Yama','sales_rsm',2,'EVAL-SAL-001','Sales','Regional Sales Manager'),
    ('sales.manager@anerp.test','Olivia Naru','sales_manager',2,'EVAL-SAL-002','Sales','Sales Manager'),
    ('sales.staff@anerp.test','Noah Kila','sales_staff',3,'EVAL-SAL-003','Sales','Sales Officer'),
    ('sales.finance@anerp.test','Grace Toma','sales_finance_liaison',2,'EVAL-SAL-004','Sales','Sales & Finance Liaison'),
    ('procurement.hod@anerp.test','Andrew Pai','procurement_hod',1,'EVAL-PRO-001','Procurement','Procurement HOD'),
    ('procurement.manager@anerp.test','Maria Tabi','procurement_manager',1,'EVAL-PRO-002','Procurement','Procurement Manager'),
    ('purchasing.staff@anerp.test','Isaac Wopa','purchasing_staff',1,'EVAL-PRO-003','Procurement','Purchasing Officer'),
    ('hr.hod@anerp.test','Janet Saki','hr_hod',1,'EVAL-HR-001','Human Resources','HR HOD'),
    ('hr.manager@anerp.test','Alice Yama','hr_manager',1,'EVAL-HR-002','Human Resources','HR Manager'),
    ('hr.staff@anerp.test','Joseph Kora','hr_staff',1,'EVAL-HR-003','Human Resources','HR Officer'),
    ('inventory.manager@anerp.test','Thomas Pila','inventory_manager',3,'EVAL-INV-001','Inventory','Inventory Manager'),
    ('warehouse.staff@anerp.test','Mary Wali','warehouse_staff',3,'EVAL-INV-002','Inventory','Warehouse Officer'),
    ('employee.selfservice@anerp.test','Leah Kopa','employee_self_service',1,'EVAL-HR-004','Operations','Employee')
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
),
membership AS (
  INSERT INTO public.company_user(company_id,user_id,branch_id,role_code,is_active,access_expires_at)
  SELECT 1,s.user_id,s.branch_id,s.role_code,TRUE,now()+interval '365 days'
    FROM staff_rows s
  ON CONFLICT(company_id,user_id) DO UPDATE
    SET branch_id=EXCLUDED.branch_id,role_code=EXCLUDED.role_code,is_active=TRUE,
        access_expires_at=EXCLUDED.access_expires_at
  RETURNING user_id
)
INSERT INTO public.employees(company_id,branch_id,employee_number,first_name,last_name,email,department,position,status)
SELECT 1,s.branch_id,s.employee_number,
       split_part(s.display_name,' ',1),
       substr(s.display_name,length(split_part(s.display_name,' ',1))+2),
       s.email,s.department,s.position,'active'
  FROM staff_rows s
ON CONFLICT(company_id,employee_number) DO UPDATE
  SET branch_id=EXCLUDED.branch_id,first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,
      email=EXCLUDED.email,department=EXCLUDED.department,position=EXCLUDED.position,status='active';

-- Keep the existing administrator credential, but make its role explicitly read-only.
UPDATE public.users
   SET name='Test Company Administrator',
       password_hash='pbkdf2$310000$anerpDemoEval2026salt$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c'
 WHERE lower(email)='demo.admin@anerp.test';

UPDATE public.company_user cu
   SET role_code='evaluation_admin',is_active=TRUE,access_expires_at=now()+interval '365 days'
  FROM public.users u
 WHERE cu.user_id=u.id AND cu.company_id=1 AND lower(u.email)='demo.admin@anerp.test';

-- Keep the original entry-level employee login on the same published test password.
UPDATE public.users
   SET password_hash='pbkdf2$310000$anerpDemoEval2026salt$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c'
 WHERE lower(email)='employee.selfservice@anerp.test';

-- Starter records provide work for HOD and manager approvals on first sign-in.
WITH starter(module_key,submodule_key,reference,title,status,creator_email) AS (
  VALUES
    ('finance','journals','EV-FIN-99001','December month-end accrual journal','submitted','finance.manager.gl@anerp.test'),
    ('finance','bills','EV-FIN-99002','Lae office supplier bill review','draft','finance.manager.ap@anerp.test'),
    ('payroll','runs','EV-PAY-99001','Fortnightly payroll preparation - test run','submitted','payroll.staff@anerp.test'),
    ('sales','orders','EV-SAL-99001','Regional customer order review','submitted','sales.staff@anerp.test'),
    ('sales','orders','EV-SAL-99002','Port Moresby wholesale order draft','draft','sales.manager@anerp.test'),
    ('procurement','orders','EV-PRO-99001','Warehouse replenishment purchase order','submitted','purchasing.staff@anerp.test'),
    ('hr','leave','EV-HR-99001','Employee annual leave request','submitted','demo.employee@anerp.test'),
    ('inventory','counts','EV-INV-99001','Goroka cycle-count variance adjustment','submitted','warehouse.staff@anerp.test')
),
inserted AS (
  INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
  SELECT 1,s.module_key,s.submodule_key,s.reference,s.title,s.status,
         jsonb_build_object('note','Preloaded synthetic evaluation example'),u.id
    FROM starter s JOIN public.users u ON lower(u.email)=lower(s.creator_email)
  ON CONFLICT(company_id,reference) DO NOTHING
  RETURNING id,company_id,created_by,status
)
INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
SELECT i.company_id,i.id,i.created_by,'seeded',NULL,i.status,jsonb_build_object('source','evaluation seed')
FROM inserted i;

COMMIT;
