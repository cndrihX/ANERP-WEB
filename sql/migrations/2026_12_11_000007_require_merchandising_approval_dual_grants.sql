-- Require both the Merchandising business approval grant and the protected
-- department approval grant in the database workflow, not only in the UI.
BEGIN;

DO $patch$
DECLARE
  definition text;
  permission_case text := $old$    WHEN 'approve' THEN 'approval.manage.merchandising'
    WHEN 'reject' THEN 'approval.manage.merchandising'$old$;
  hardened_case text := $new$    WHEN 'approve' THEN 'merchandising.approve'
    WHEN 'reject' THEN 'merchandising.approve'$new$;
  permission_guard text := $old$    RAISE EXCEPTION 'The assigned evaluation role does not grant this Merchandising action' USING ERRCODE='42501';
  END IF;$old$;
  hardened_guard text := $new$    RAISE EXCEPTION 'The assigned evaluation role does not grant this Merchandising action' USING ERRCODE='42501';
  END IF;

  IF p_action_key IN ('approve','reject') THEN
    IF EXISTS (
      SELECT 1 FROM public.company_user_permissions up
       WHERE up.company_id=p_company_id AND up.user_id=p_actor_user_id
         AND up.permission_code='approval.manage.merchandising' AND up.effect='deny'
    ) THEN
      RAISE EXCEPTION 'Merchandising approval denied by user permission override' USING ERRCODE='42501';
    END IF;
    IF v_role_code NOT IN ('owner','admin') AND NOT EXISTS (
      SELECT 1 FROM public.demo_role_action_permissions rp
       WHERE rp.role_code=v_role_code AND rp.permission_code='approval.manage.merchandising'
    ) THEN
      RAISE EXCEPTION 'The assigned role lacks Merchandising approval authority' USING ERRCODE='42501';
    END IF;
  END IF;$new$;
BEGIN
  SELECT pg_get_functiondef(
    'public.anerp_demo_merchandising_action(bigint,bigint,text,text,bigint,text,jsonb)'::regprocedure
  ) INTO definition;

  IF definition IS NULL THEN
    RAISE EXCEPTION 'The Merchandising evaluation action function must be installed before approval hardening';
  END IF;
  IF position(permission_case IN definition) = 0 OR position(permission_guard IN definition) = 0 THEN
    RAISE EXCEPTION 'Unexpected Merchandising action function definition; refusing an unsafe partial patch';
  END IF;

  definition := replace(definition, permission_case, hardened_case);
  definition := replace(definition, permission_guard, hardened_guard);
  EXECUTE definition;
END;
$patch$;

COMMIT;
