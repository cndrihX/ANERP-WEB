-- Extend the isolated evaluation workflow ledger for Merchandising.
-- The function validates active membership and role permissions in PostgreSQL.
BEGIN;

ALTER TABLE public.demo_action_records DROP CONSTRAINT IF EXISTS demo_action_records_status_check;
ALTER TABLE public.demo_action_records ADD CONSTRAINT demo_action_records_status_check
  CHECK (status IN ('draft','submitted','approved','posted','completed','rejected'));

INSERT INTO public.demo_role_action_permissions (role_code, permission_code) VALUES
  ('merchandising_hod','merchandising.create'),
  ('merchandising_hod','merchandising.manage'),
  ('merchandising_hod','merchandising.approve'),
  ('merchandising_hod','approval.manage.merchandising'),
  ('merchandising_manager','merchandising.create'),
  ('merchandising_manager','merchandising.manage'),
  ('merchandising_staff','merchandising.create')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.anerp_demo_merchandising_action(
  p_company_id bigint, p_actor_user_id bigint, p_submodule_key text,
  p_action_key text, p_record_id bigint, p_title text, p_details jsonb DEFAULT '{}'::jsonb
)
RETURNS TABLE (id bigint, reference varchar(60), title varchar(180), status varchar(24),
               module_key varchar(40), submodule_key varchar(80), updated_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public
AS $function$
DECLARE
  v_role_code text; v_permission text; v_from_status text; v_to_status text;
  v_record_id bigint; v_creator bigint; v_record_submodule text; v_reference varchar(60);
BEGIN
  IF p_company_id IS NULL OR p_actor_user_id IS NULL OR p_submodule_key <> 'campaigns'
     OR p_action_key NOT IN ('create','submit','approve','reject','post','complete') THEN
    RAISE EXCEPTION 'Invalid Merchandising evaluation action' USING ERRCODE='22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.companies c WHERE c.id=p_company_id
      AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE) THEN
    RAISE EXCEPTION 'Merchandising evaluation actions are limited to the Kumul Trade & Logistics test company' USING ERRCODE='42501';
  END IF;
  SELECT cu.role_code INTO v_role_code
    FROM public.company_user cu
    JOIN public.users u ON u.id=cu.user_id AND u.is_active=TRUE
    JOIN public.companies c ON c.id=cu.company_id
   WHERE cu.company_id=p_company_id AND cu.user_id=p_actor_user_id AND cu.is_active=TRUE
     AND (cu.access_expires_at IS NULL OR cu.access_expires_at>now())
     AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE;
  IF v_role_code IS NULL THEN RAISE EXCEPTION 'An active test-company staff membership is required' USING ERRCODE='42501'; END IF;
  IF v_role_code='evaluation_admin' THEN RAISE EXCEPTION 'The test company administrator is read-only' USING ERRCODE='42501'; END IF;

  v_permission := CASE p_action_key
    WHEN 'create' THEN 'merchandising.create'
    WHEN 'submit' THEN 'merchandising.create'
    WHEN 'approve' THEN 'approval.manage.merchandising'
    WHEN 'reject' THEN 'approval.manage.merchandising'
    WHEN 'post' THEN 'merchandising.manage'
    WHEN 'complete' THEN 'merchandising.manage'
  END;
  IF EXISTS (SELECT 1 FROM public.company_user_permissions up
      WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
        AND up.permission_code=v_permission AND up.effect='deny') THEN
    RAISE EXCEPTION 'Merchandising action denied by user permission override' USING ERRCODE='42501';
  END IF;
  IF v_role_code NOT IN ('owner','admin') AND NOT EXISTS (
      SELECT 1 FROM public.demo_role_action_permissions rp
       WHERE rp.role_code=v_role_code AND rp.permission_code=v_permission
  ) AND NOT (
       v_permission NOT LIKE 'approval.%'
       AND v_permission <> 'merchandising.approve'
       AND EXISTS (
         SELECT 1 FROM public.company_user_permissions up
          WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
            AND up.permission_code=v_permission AND up.effect='allow'
       )
     ) THEN
    RAISE EXCEPTION 'The assigned evaluation role does not grant this Merchandising action' USING ERRCODE='42501';
  END IF;

  IF p_action_key='create' THEN
    IF p_record_id IS NOT NULL OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 3 AND 180 THEN
      RAISE EXCEPTION 'Enter a campaign title between 3 and 180 characters' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
    VALUES(p_company_id,'merchandising','campaigns','TMP-'||gen_random_uuid()::text,btrim(p_title),'draft',COALESCE(p_details,'{}'::jsonb),p_actor_user_id)
    RETURNING demo_action_records.id INTO v_record_id;
    v_reference := 'EV-MCH-'||lpad(v_record_id::text,5,'0');
    UPDATE public.demo_action_records r SET reference=v_reference,updated_at=now()
     WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES(p_company_id,v_record_id,p_actor_user_id,'create',NULL,'draft',COALESCE(p_details,'{}'::jsonb));
  ELSE
    IF p_record_id IS NULL THEN RAISE EXCEPTION 'Select a campaign record first' USING ERRCODE='22023'; END IF;
    SELECT r.id,r.status,r.created_by,r.submodule_key
      INTO v_record_id,v_from_status,v_creator,v_record_submodule
      FROM public.demo_action_records r
     WHERE r.id=p_record_id AND r.company_id=p_company_id AND r.module_key='merchandising'
     FOR UPDATE;
    IF v_record_id IS NULL OR v_record_submodule<>p_submodule_key THEN
      RAISE EXCEPTION 'Merchandising campaign record not found' USING ERRCODE='P0002';
    END IF;
    IF p_action_key IN ('approve','post') AND v_creator=p_actor_user_id THEN
      RAISE EXCEPTION 'A campaign creator cannot approve or activate their own campaign' USING ERRCODE='42501';
    END IF;
    v_to_status := CASE
      WHEN p_action_key='submit' AND v_from_status='draft' THEN 'submitted'
      WHEN p_action_key='approve' AND v_from_status='submitted' THEN 'approved'
      WHEN p_action_key='reject' AND v_from_status='submitted' THEN 'rejected'
      WHEN p_action_key='post' AND v_from_status='approved' THEN 'posted'
      WHEN p_action_key='complete' AND v_from_status='posted' THEN 'completed'
      ELSE NULL END;
    IF v_to_status IS NULL THEN RAISE EXCEPTION 'Invalid Merchandising transition from %',v_from_status USING ERRCODE='22023'; END IF;
    UPDATE public.demo_action_records r SET status=v_to_status,
      approved_by=CASE WHEN p_action_key='approve' THEN p_actor_user_id ELSE r.approved_by END,
      posted_by=CASE WHEN p_action_key='post' THEN p_actor_user_id ELSE r.posted_by END,updated_at=now()
      WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES(p_company_id,v_record_id,p_actor_user_id,p_action_key,v_from_status,v_to_status,COALESCE(p_details,'{}'::jsonb));
  END IF;
  RETURN QUERY SELECT r.id,r.reference,r.title,r.status,r.module_key,r.submodule_key,r.updated_at
    FROM public.demo_action_records r WHERE r.id=v_record_id AND r.company_id=p_company_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.anerp_demo_merchandising_action(bigint,bigint,text,text,bigint,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.anerp_demo_merchandising_action(bigint,bigint,text,text,bigint,text,jsonb) TO anerp_web_readonly;
COMMIT;

       WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
         AND up.permission_code=v_permission AND up.effect='allow'
  ) THEN
    RAISE EXCEPTION 'The assigned evaluation role does not grant this Merchandising action' USING ERRCODE='42501';
  END IF;

  IF p_action_key='create' THEN
    IF p_record_id IS NOT NULL OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 3 AND 180 THEN
      RAISE EXCEPTION 'Enter a campaign title between 3 and 180 characters' USING ERRCODE='22023';
    END IF;
    INSERT INTO public.demo_action_records(company_id,module_key,submodule_key,reference,title,status,details,created_by)
    VALUES(p_company_id,'merchandising','campaigns','TMP-'||gen_random_uuid()::text,btrim(p_title),'draft',COALESCE(p_details,'{}'::jsonb),p_actor_user_id)
    RETURNING demo_action_records.id INTO v_record_id;
    v_reference := 'EV-MCH-'||lpad(v_record_id::text,5,'0');
    UPDATE public.demo_action_records r SET reference=v_reference,updated_at=now()
     WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES(p_company_id,v_record_id,p_actor_user_id,'create',NULL,'draft',COALESCE(p_details,'{}'::jsonb));
  ELSE
    IF p_record_id IS NULL THEN RAISE EXCEPTION 'Select a campaign record first' USING ERRCODE='22023'; END IF;
    SELECT r.id,r.status,r.created_by,r.submodule_key
      INTO v_record_id,v_from_status,v_creator,v_record_submodule
      FROM public.demo_action_records r
     WHERE r.id=p_record_id AND r.company_id=p_company_id AND r.module_key='merchandising'
     FOR UPDATE;
    IF v_record_id IS NULL OR v_record_submodule<>p_submodule_key THEN
      RAISE EXCEPTION 'Merchandising campaign record not found' USING ERRCODE='P0002';
    END IF;
    IF p_action_key IN ('approve','post') AND v_creator=p_actor_user_id THEN
      RAISE EXCEPTION 'A staff member cannot approve or activate their own campaign' USING ERRCODE='42501';
    END IF;
    v_to_status := CASE
      WHEN p_action_key='submit' AND v_from_status='draft' THEN 'submitted'
      WHEN p_action_key='approve' AND v_from_status='submitted' THEN 'approved'
      WHEN p_action_key='reject' AND v_from_status='submitted' THEN 'rejected'
      WHEN p_action_key='post' AND v_from_status='approved' THEN 'posted'
      ELSE NULL END;
    IF v_to_status IS NULL THEN RAISE EXCEPTION 'Invalid Merchandising transition from %',v_from_status USING ERRCODE='22023'; END IF;
    UPDATE public.demo_action_records r SET status=v_to_status,
      approved_by=CASE WHEN p_action_key='approve' THEN p_actor_user_id ELSE r.approved_by END,
      posted_by=CASE WHEN p_action_key='post' THEN p_actor_user_id ELSE r.posted_by END,updated_at=now()
      WHERE r.id=v_record_id AND r.company_id=p_company_id;
    INSERT INTO public.demo_action_events(company_id,record_id,actor_user_id,action_key,from_status,to_status,details)
    VALUES(p_company_id,v_record_id,p_actor_user_id,p_action_key,v_from_status,v_to_status,COALESCE(p_details,'{}'::jsonb));
  END IF;
  RETURN QUERY SELECT r.id,r.reference,r.title,r.status,r.module_key,r.submodule_key,r.updated_at
    FROM public.demo_action_records r WHERE r.id=v_record_id AND r.company_id=p_company_id;
END;
$function$;

REVOKE ALL ON FUNCTION public.anerp_demo_merchandising_action(bigint,bigint,text,text,bigint,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.anerp_demo_merchandising_action(bigint,bigint,text,text,bigint,text,jsonb) TO anerp_web_readonly;
COMMIT;
