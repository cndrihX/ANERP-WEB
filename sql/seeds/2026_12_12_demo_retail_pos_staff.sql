-- Retail and POS evaluation users for the isolated Kumul Trade & Logistics demo tenant.
-- All accounts use ANERP-Eval-2026! and contain synthetic data only.
BEGIN;

WITH staff(email,display_name,role_code,employee_number,department,position) AS (
 VALUES
 ('retail.hod@anerp.test','Diana Kila','retail_hod','EVAL-RTL-001','Retail','Retail HOD'),
 ('retail.manager@anerp.test','Thomas Wari','retail_manager','EVAL-RTL-002','Retail','Retail Manager'),
 ('retail.assistant.manager@anerp.test','Martha Nali','retail_assistant_manager','EVAL-RTL-003','Retail','Assistant Retail Manager'),
 ('retail.supervisor@anerp.test','Peter Saki','retail_supervisor','EVAL-RTL-004','Retail','Store Supervisor'),
 ('retail.staff@anerp.test','Lucy Toma','retail_staff','EVAL-RTL-005','Retail','Retail Assistant'),
 ('retail.merchandising.staff@anerp.test','Sarah Pai','retail_merchandising_staff','EVAL-RTL-006','Retail','Retail Merchandising Officer'),
 ('retail.stock.controller@anerp.test','Brian Kila','retail_stock_controller','EVAL-RTL-007','Retail','Retail Stock Controller'),
 ('retail.returns@anerp.test','Anna Naru','retail_returns_officer','EVAL-RTL-008','Retail','Returns Officer'),
 ('pos.manager@anerp.test','James Wari','pos_manager','EVAL-POS-001','Point of Sale','POS Manager'),
 ('pos.supervisor@anerp.test','Grace Nali','pos_supervisor','EVAL-POS-002','Point of Sale','POS Supervisor'),
 ('pos.senior.cashier@anerp.test','Mary Toma','pos_senior_cashier','EVAL-POS-003','Point of Sale','Senior Cashier'),
 ('pos.cashier@anerp.test','David Pai','pos_cashier','EVAL-POS-004','Point of Sale','Cashier'),
 ('pos.auditor@anerp.test','John Saki','pos_auditor','EVAL-POS-005','Point of Sale','POS Auditor')
), upserted_users AS (
 INSERT INTO public.users(name,email,password_hash,is_active)
 SELECT s.display_name,s.email,
  'pbkdf2$310000$anerpDemoEval2026salt$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c',
  TRUE
 FROM staff s
 ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,is_active=TRUE
 RETURNING id,email
), staff_rows AS (
 SELECT s.*,u.id AS user_id FROM staff s JOIN upserted_users u ON lower(u.email)=lower(s.email)
), memberships AS (
 INSERT INTO public.company_user(company_id,user_id,branch_id,role_code,is_active,access_expires_at)
 SELECT c.id,s.user_id,NULL,s.role_code,TRUE,now()+interval '365 days'
 FROM staff_rows s CROSS JOIN public.companies c
 WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
 ON CONFLICT(company_id,user_id) DO UPDATE
 SET branch_id=NULL,role_code=EXCLUDED.role_code,is_active=TRUE,access_expires_at=EXCLUDED.access_expires_at
 RETURNING user_id
)
INSERT INTO public.employees(company_id,branch_id,employee_number,first_name,last_name,email,department,position,status)
SELECT c.id,NULL,s.employee_number,split_part(s.display_name,' ',1),
 substr(s.display_name,length(split_part(s.display_name,' ',1))+2),
 s.email,s.department,s.position,'active'
FROM staff_rows s CROSS JOIN public.companies c
WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
ON CONFLICT(company_id,employee_number) DO UPDATE
SET first_name=EXCLUDED.first_name,last_name=EXCLUDED.last_name,email=EXCLUDED.email,
 department=EXCLUDED.department,position=EXCLUDED.position,status='active';

INSERT INTO public.demo_role_action_permissions(role_code,permission_code) VALUES
 ('retail_hod','sales.create'),('retail_hod','sales.approve'),('retail_hod','sales.fulfill'),('retail_hod','inventory.manage'),('retail_hod','merchandising.create'),('retail_hod','merchandising.manage'),
 ('retail_manager','sales.create'),('retail_manager','sales.fulfill'),('retail_manager','inventory.manage'),('retail_manager','merchandising.create'),('retail_manager','merchandising.manage'),
 ('retail_assistant_manager','sales.create'),('retail_assistant_manager','sales.fulfill'),('retail_assistant_manager','inventory.manage'),
 ('retail_supervisor','sales.create'),('retail_supervisor','sales.fulfill'),('retail_supervisor','inventory.manage'),
 ('retail_staff','sales.create'),('retail_merchandising_staff','merchandising.create'),
 ('retail_stock_controller','inventory.manage'),('retail_stock_controller','inventory.receive'),('retail_stock_controller','inventory.transfer'),
 ('retail_returns_officer','sales.create'),
 ('pos_manager','sales.create'),('pos_manager','sales.approve'),
 ('pos_supervisor','sales.create'),('pos_senior_cashier','sales.create'),('pos_cashier','sales.create')
ON CONFLICT DO NOTHING;

INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
SELECT c.id,'sales','pos','EV-POS-90001','Lae Store POS opening shift','submitted',
 jsonb_build_object('store','Lae Retail Store','terminal','POS-LAE-01','currency','PGK','cash_float',500,'note','Synthetic POS shift record; no real payment or cash movement'),
 u.id
FROM public.companies c JOIN public.users u ON lower(u.email)='pos.cashier@anerp.test'
WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
ON CONFLICT(company_id,reference) DO NOTHING;

COMMIT;
