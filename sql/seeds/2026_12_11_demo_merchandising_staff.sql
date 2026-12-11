-- Merchandising HOD, Manager and Staff accounts for the isolated Kumul Trade & Logistics evaluation tenant.
-- Same published evaluation-only password as the other seeded staff: ANERP-Eval-2026!
BEGIN;

WITH staff(email,display_name,role_code,employee_number,department,position) AS (
  VALUES
    ('merchandising.hod@anerp.test','Miriam Kila','merchandising_hod','EVAL-MCH-001','Merchandising','Merchandising HOD'),
    ('merchandising.manager@anerp.test','Peter Wari','merchandising_manager','EVAL-MCH-002','Merchandising','Merchandising Manager'),
    ('merchandising.staff@anerp.test','Lydia Naru','merchandising_staff','EVAL-MCH-003','Merchandising','Merchandising Officer')
),
upserted_users AS (
  INSERT INTO public.users(name,email,password_hash,is_active)
  SELECT s.display_name,s.email,
    'pbkdf2$310000$anerpDemoEval2026salt$c7ec8e53fb6f2db53537aa26def4185a946e8fbf73d71371a9cad66ca7956c5ee787e151463274f4fddcb62ff6198e41047b03b3ae7835d2b28c078ce657451c',
    TRUE
  FROM staff s
  ON CONFLICT(email) DO UPDATE SET name=EXCLUDED.name,password_hash=EXCLUDED.password_hash,is_active=TRUE
  RETURNING id,email
),
staff_rows AS (
  SELECT s.*,u.id AS user_id FROM staff s JOIN upserted_users u ON lower(u.email)=lower(s.email)
),
memberships AS (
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

WITH starter AS (
  INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
  SELECT c.id,'merchandising','campaigns','EV-MCH-99001',
         'December seasonal front-of-store campaign','submitted',
         jsonb_build_object('campaign_type','seasonal','starts_on','2026-12-12','ends_on','2026-12-31',
           'budget_pgtk',12000,'discount_percent',10,'assortment',jsonb_build_array(
             jsonb_build_object('sku','GEN-014','placement','Front display','target_quantity',40,'promotional_price',18.50),
             jsonb_build_object('sku','SAF-008','placement','End cap','target_quantity',25,'promotional_price',12.00)),
           'note','Synthetic starter campaign; no operational price or stock changes'),
         u.id
    FROM public.companies c
    JOIN public.users u ON lower(u.email)='merchandising.staff@anerp.test'
   WHERE c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
  ON CONFLICT(company_id,reference) DO NOTHING
  RETURNING id,company_id,created_by,status
)
INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
SELECT company_id,id,created_by,'seeded',NULL,status,jsonb_build_object('source','Merchandising evaluation seed')
FROM starter;

COMMIT;
