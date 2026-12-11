-- Isolated evaluation-company staff workflow ledger.
-- These records are synthetic and never write to operational ERP ledgers.
BEGIN;

CREATE TABLE IF NOT EXISTS public.demo_role_action_permissions (
  role_code varchar(60) NOT NULL,
  permission_code varchar(100) NOT NULL,
  PRIMARY KEY (role_code, permission_code)
);

INSERT INTO public.demo_role_action_permissions (role_code, permission_code) VALUES
  ('finance_hod','finance.create'),('finance_hod','approval.manage.finance'),('finance_hod','finance.post'),
  ('finance_manager_gl','finance.create'),('finance_manager_ap','finance.create'),('accountant','finance.create'),
  ('payroll_hod','payroll.create'),('payroll_hod','payroll.approve'),('payroll_hod','approval.manage.payroll'),
  ('payroll_manager','payroll.create'),('payroll_staff','payroll.create'),('payroll_finance_liaison','payroll.create'),
  ('sales_rsm','sales.approve'),('sales_rsm','approval.manage.sales'),
  ('sales_manager','sales.create'),('sales_manager','sales.fulfill'),('sales_staff','sales.create'),('sales_staff','sales.fulfill'),
  ('sales_finance_liaison','sales.create'),
  ('procurement_hod','procurement.create'),('procurement_hod','procurement.submit'),('procurement_hod','procurement.approve'),('procurement_hod','procurement.receive'),
  ('procurement_manager','procurement.create'),('procurement_manager','procurement.submit'),('procurement_manager','procurement.receive'),
  ('purchasing_staff','procurement.create'),('purchasing_staff','procurement.submit'),
  ('hr_hod','hr.manage'),('hr_hod','hr.leave.approve'),('hr_hod','approval.manage.hr'),
  ('hr_manager','hr.manage'),('hr_manager','hr.leave.submit'),('employee','hr.leave.submit'),('employee_self_service','hr.leave.submit'),
  ('inventory_manager','inventory.manage'),('inventory_manager','inventory.adjust.approve'),('inventory_manager','inventory.receive'),('inventory_manager','inventory.transfer')
ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS public.demo_action_records (
  id bigserial PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  module_key varchar(40) NOT NULL,
  submodule_key varchar(80) NOT NULL,
  reference varchar(60) NOT NULL,
  title varchar(180) NOT NULL,
  status varchar(24) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','submitted','approved','posted','rejected')),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by bigint NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  approved_by bigint REFERENCES public.users(id) ON DELETE SET NULL,
  posted_by bigint REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, reference)
);

CREATE TABLE IF NOT EXISTS public.demo_action_events (
  id bigserial PRIMARY KEY,
  company_id bigint NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  record_id bigint NOT NULL REFERENCES public.demo_action_records(id) ON DELETE CASCADE,
  actor_user_id bigint NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  action_key varchar(24) NOT NULL,
  from_status varchar(24),
  to_status varchar(24) NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  details jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS demo_action_records_company_module_updated_idx
  ON public.demo_action_records (company_id,module_key,submodule_key,updated_at DESC);
CREATE INDEX IF NOT EXISTS demo_action_events_company_record_time_idx
  ON public.demo_action_events (company_id,record_id,occurred_at DESC);

CREATE OR REPLACE FUNCTION public.anerp_demo_record_action(
  p_company_id bigint,
  p_actor_user_id bigint,
  p_module_key text,
  p_submodule_key text,
  p_action_key text,
  p_record_id bigint,
  p_title text,
  p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  id bigint,
  reference varchar(60),
  title varchar(180),
  status varchar(24),
  module_key varchar(40),
  submodule_key varchar(80),
  updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_role_code text;
  v_permission text;
  v_from_status text;
  v_to_status text;
  v_record_id bigint;
  v_creator bigint;
  v_record_module text;
  v_record_submodule text;
  v_reference varchar(60);
  v_title varchar(180);
BEGIN
  IF p_company_id IS NULL OR p_actor_user_id IS NULL
     OR p_module_key NOT IN ('finance','payroll','sales','procurement','hr','inventory')
     OR p_action_key NOT IN ('create','submit','approve','post','reject')
     OR p_submodule_key IS NULL OR length(p_submodule_key) > 80 THEN
    RAISE EXCEPTION 'Invalid evaluation action request' USING ERRCODE='22023';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.companies c
     WHERE c.id=p_company_id AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
  ) THEN
    RAISE EXCEPTION 'Evaluation actions are limited to the Kumul Trade & Logistics test company' USING ERRCODE='42501';
  END IF;

  SELECT cu.role_code INTO v_role_code
    FROM public.company_user cu
    JOIN public.users u ON u.id=cu.user_id AND u.is_active=TRUE
    JOIN public.companies c ON c.id=cu.company_id
   WHERE cu.company_id=p_company_id AND cu.user_id=p_actor_user_id
     AND cu.is_active=TRUE AND (cu.access_expires_at IS NULL OR cu.access_expires_at>now())
     AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE;
  IF v_role_code IS NULL THEN
    RAISE EXCEPTION 'An active test-company staff membership is required' USING ERRCODE='42501';
  END IF;

  IF v_role_code='evaluation_admin' THEN
    RAISE EXCEPTION 'The test company administrator is read-only' USING ERRCODE='42501';
  END IF;

  v_permission := CASE
    WHEN p_module_key='hr' AND p_submodule_key='leave' AND p_action_key IN ('create','submit') THEN 'hr.leave.submit'
    WHEN p_module_key='finance' THEN CASE p_action_key WHEN 'create' THEN 'finance.create' WHEN 'submit' THEN 'finance.create' WHEN 'approve' THEN 'approval.manage.finance' WHEN 'post' THEN 'finance.post' WHEN 'reject' THEN 'approval.manage.finance' END
    WHEN p_module_key='payroll' THEN CASE p_action_key WHEN 'create' THEN 'payroll.create' WHEN 'submit' THEN 'payroll.create' WHEN 'approve' THEN 'payroll.approve' WHEN 'post' THEN 'payroll.approve' WHEN 'reject' THEN 'payroll.approve' END
    WHEN p_module_key='sales' THEN CASE p_action_key WHEN 'create' THEN 'sales.create' WHEN 'submit' THEN 'sales.create' WHEN 'approve' THEN 'sales.approve' WHEN 'post' THEN 'sales.fulfill' WHEN 'reject' THEN 'sales.approve' END
    WHEN p_module_key='procurement' THEN CASE p_action_key WHEN 'create' THEN 'procurement.create' WHEN 'submit' THEN 'procurement.submit' WHEN 'approve' THEN 'procurement.approve' WHEN 'post' THEN 'procurement.receive' WHEN 'reject' THEN 'procurement.approve' END
    WHEN p_module_key='hr' THEN CASE p_action_key WHEN 'create' THEN 'hr.manage' WHEN 'submit' THEN 'hr.leave.submit' WHEN 'approve' THEN 'hr.leave.approve' WHEN 'post' THEN 'hr.leave.approve' WHEN 'reject' THEN 'hr.leave.approve' END
    WHEN p_module_key='inventory' THEN CASE p_action_key WHEN 'create' THEN 'inventory.manage' WHEN 'submit' THEN 'inventory.manage' WHEN 'approve' THEN 'inventory.adjust.approve' WHEN 'post' THEN 'inventory.manage' WHEN 'reject' THEN 'inventory.adjust.approve' END
  END;

  IF v_permission IS NULL THEN
    RAISE EXCEPTION 'This action is not available for the selected evaluation module' USING ERRCODE='42501';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.company_user_permissions up
     WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
       AND up.permission_code=v_permission AND up.effect='deny'
  ) THEN
    RAISE EXCEPTION 'This action is denied by the staff permission override' USING ERRCODE='42501';
  END IF;

  IF v_role_code NOT IN ('owner','admin')
     AND NOT EXISTS (
       SELECT 1 FROM public.demo_role_action_permissions rp
        WHERE rp.role_code=v_role_code AND rp.permission_code=v_permission
     ) AND NOT (
       v_permission NOT LIKE 'approval.%'
       AND v_permission NOT IN ('finance.post','payroll.approve','sales.approve','procurement.approve','hr.leave.approve','inventory.adjust.approve')
       AND EXISTS (
         SELECT 1 FROM public.company_user_permissions up
          WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
            AND up.permission_code=v_permission AND up.effect='allow'
       )
     ) THEN
    RAISE EXCEPTION 'The assigned evaluation role does not grant this action' USING ERRCODE='42501';
  END IF;

  IF p_action_key='create' THEN
    IF p_record_id IS NOT NULL OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 3 AND 180 THEN
      RAISE EXCEPTION 'Enter a record title between 3 and 180 characters' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.demo_action_records
      (company_id,module_key,submodule_key,reference,title,status,details,created_by)
    VALUES
      (p_company_id,p_module_key,p_submodule_key,'TMP-' || gen_random_uuid()::text,btrim(p_title),'draft',
       COALESCE(p_details,'{}'::jsonb),p_actor_user_id)
    RETURNING demo_action_records.id INTO v_record_id;
    v_reference := 'EV-' || upper(left(p_module_key,3)) || '-' || lpad(v_record_id::text,5,'0');
    UPDATE public.demo_action_records r SET reference=v_reference,updated_at=now()
     WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES (p_company_id,v_record_id,p_actor_user_id,'create',NULL,'draft',COALESCE(p_details,'{}'::jsonb));
  ELSE
    IF p_record_id IS NULL THEN
      RAISE EXCEPTION 'Select an evaluation record first' USING ERRCODE='22023';
    END IF;
    SELECT r.id,r.status,r.created_by,r.module_key,r.submodule_key,r.title
      INTO v_record_id,v_from_status,v_creator,v_record_module,v_record_submodule,v_title
      FROM public.demo_action_records r
     WHERE r.id=p_record_id AND r.company_id=p_company_id
     FOR UPDATE;
    IF v_record_id IS NULL THEN
      RAISE EXCEPTION 'Evaluation record not found' USING ERRCODE='P0002';
    END IF;
    IF v_record_module <> p_module_key OR v_record_submodule <> p_submodule_key THEN
      RAISE EXCEPTION 'The selected record belongs to a different evaluation module' USING ERRCODE='42501';
    END IF;
    IF p_action_key IN ('approve','post') AND v_creator=p_actor_user_id THEN
      RAISE EXCEPTION 'A staff member cannot approve or post their own evaluation record' USING ERRCODE='42501';
    END IF;
    v_from_status := (SELECT r.status FROM public.demo_action_records r WHERE r.id=v_record_id);
    v_to_status := CASE
      WHEN p_action_key='submit' AND v_from_status='draft' THEN 'submitted'
      WHEN p_action_key='approve' AND v_from_status='submitted' THEN 'approved'
      WHEN p_action_key='post' AND v_from_status='approved' THEN 'posted'
      WHEN p_action_key='reject' AND v_from_status='submitted' THEN 'rejected'
      ELSE NULL
    END;
    IF v_to_status IS NULL THEN
      RAISE EXCEPTION 'This workflow transition is not valid from status %',v_from_status USING ERRCODE='22023';
    END IF;
    UPDATE public.demo_action_records r
       SET status=v_to_status,
           approved_by=CASE WHEN p_action_key='approve' THEN p_actor_user_id ELSE r.approved_by END,
           posted_by=CASE WHEN p_action_key='post' THEN p_actor_user_id ELSE r.posted_by END,
           updated_at=now()
     WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES (p_company_id,v_record_id,p_actor_user_id,p_action_key,v_from_status,v_to_status,COALESCE(p_details,'{}'::jsonb));
  END IF;

  RETURN QUERY
    SELECT r.id,r.reference,r.title,r.status,r.module_key,r.submodule_key,r.updated_at
      FROM public.demo_action_records r
     WHERE r.id=v_record_id AND r.company_id=p_company_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.anerp_demo_record_action(bigint,bigint,text,text,text,bigint,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.anerp_demo_record_action(bigint,bigint,text,text,text,bigint,text,jsonb) TO anerp_web_readonly;
GRANT SELECT ON public.demo_action_records,public.demo_action_events TO anerp_web_readonly;

COMMIT;
