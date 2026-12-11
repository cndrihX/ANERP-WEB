-- One-time, least-privilege creation of the first ANERP platform administrator.
-- Apply as the database owner after the platform schema and runtime role exist.
-- The web runtime receives EXECUTE on the bootstrap function plus UPDATE on the
-- last-login timestamp only. It receives no direct write access to credentials,
-- role, permissions, active status, invitations or audit records.

CREATE OR REPLACE FUNCTION public.bootstrap_initial_platform_admin(
  p_token_hash text,
  p_email text,
  p_display_name text,
  p_password_hash text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $bootstrap$
DECLARE
  v_invitation_id bigint;
  v_user_id bigint;
  v_user_email text;
  v_display_name text;
  v_role_code text;
BEGIN
  IF p_token_hash IS NULL
     OR p_token_hash !~ '^[0-9a-f]{64}$'
     OR p_email IS NULL
     OR p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
     OR p_display_name IS NULL
     OR length(btrim(p_display_name)) NOT BETWEEN 1 AND 160
     OR p_password_hash IS NULL
     OR p_password_hash !~ '^pbkdf2\$310000\$[A-Za-z0-9_-]{24}\$[0-9a-f]{128}$' THEN
    RAISE EXCEPTION 'Invalid initial administrator bootstrap input'
      USING ERRCODE = '22023';
  END IF;

  -- Validate and lock the one-time invitation before taking the global first-user lock.
  SELECT t.id
    INTO v_invitation_id
    FROM public.platform_bootstrap_tokens AS t
   WHERE t.token_hash = p_token_hash::character(64)
     AND lower(t.email) = lower(btrim(p_email))
     AND t.used_at IS NULL
     AND t.expires_at > clock_timestamp()
   FOR UPDATE;

  IF v_invitation_id IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid_invitation');
  END IF;

  -- Serialize competing invitations so the platform can never get two initial admins.
  LOCK TABLE public.platform_users IN EXCLUSIVE MODE;

  IF EXISTS (SELECT 1 FROM public.platform_users LIMIT 1) THEN
    RETURN jsonb_build_object('status', 'already_created');
  END IF;

  INSERT INTO public.platform_users
    (email, display_name, password_hash, role_code, permissions, is_active)
  VALUES
    (lower(btrim(p_email)), btrim(p_display_name), p_password_hash,
     'super_admin', '[]'::jsonb, TRUE)
  RETURNING id, email, display_name, role_code
       INTO v_user_id, v_user_email, v_display_name, v_role_code;

  UPDATE public.platform_bootstrap_tokens
     SET used_at = clock_timestamp()
   WHERE id = v_invitation_id
     AND used_at IS NULL;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Initial administrator invitation was already consumed'
      USING ERRCODE = '40001';
  END IF;

  INSERT INTO public.platform_audit_log
    (actor_platform_user_id, action, resource_type, resource_id, details)
  VALUES
    (v_user_id, 'PLATFORM_SUPER_ADMIN_BOOTSTRAPPED',
     'platform_users', v_user_id::text, '{}'::jsonb);

  RETURN jsonb_build_object(
    'status', 'created',
    'user', jsonb_build_object(
      'id', v_user_id,
      'email', v_user_email,
      'display_name', v_display_name,
      'role_code', v_role_code
    )
  );
END;
$bootstrap$;

REVOKE ALL ON FUNCTION public.bootstrap_initial_platform_admin(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.bootstrap_initial_platform_admin(text,text,text,text) TO anerp_web_readonly;
GRANT UPDATE (last_login_at) ON TABLE public.platform_users TO anerp_web_readonly;
