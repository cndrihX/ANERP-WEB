# ANERP-WEB integration

ANERP-WEB is a server-side consumer of the ANERP OVA's versioned HTTPS API.

## Endpoint directions (do not interchange these settings)

- `ANERP_API_BASE_URL` is the server-only OVA API origin used by WEB to read the PNG blueprint catalogue and validate a proposed organization graph. It must point to the OVA API host, not to this WEB deployment.
- `ANERP_SANDBOX_API_URL` is the server-only OVA sandbox/session API origin used for isolated sandbox sign-in, provisioning, introspection and revocation. It may use the same OVA origin as `ANERP_API_BASE_URL`, but the setting remains explicit.
- `ANERP_LICENSE_URL` is **not** a WEB environment variable. On each installed OVA, it points in the opposite direction to the canonical ANERP-WEB licensing issuer.
- The canonical WEB issuer is the HTTPS origin stored in Super Admin → System settings → Domain & endpoints. Activation, validation and signed entitlement issuers are derived from that single setting.

## OVA blueprint API

- `GET /api/v1/blueprints`
- `GET /api/v1/blueprints/{BLUEPRINT_CODE}`
- `POST /api/v1/blueprints/validate`

Configure `ANERP_API_BASE_URL` in the ANERP-WEB server environment. Do not expose either OVA origin or any future service credential through a `NEXT_PUBLIC_*` variable. The URL is validated as a public HTTPS origin and the API client uses uncached requests, a 12-second timeout and redirect rejection.

ANERP remains authoritative for blueprint definitions and graph validation. The WEB portal binds proposal ownership to the authenticated customer company; it never accepts a caller-supplied company ID as authority. A proposal is not stored unless the OVA validation endpoint confirms the submitted blueprint.

## Licensing issuer and future domain changes

The public WEB origin is configured in Super Admin settings, not duplicated across activation and validation route code. Changing it requires:
1. Add and verify the new domain on the Vercel project (or the future host) and confirm HTTPS is working.
2. Change the canonical public origin in Super Admin → Domain & endpoints and confirm the OVA issuer migration warning.
3. Update every installed OVA's `ANERP_LICENSE_URL` to the exact new origin before its next online validation.
4. Verify activation and validation endpoint health on the new origin before retiring the previous domain.

The Oracle OVA environment is managed separately from the WEB Vercel environment. Do not set WEB's `ANERP_API_BASE_URL` to the WEB origin or set OVA's `ANERP_LICENSE_URL` to the OVA origin.

## Sandbox and proposal boundaries

The sandbox endpoint uses a separate signed HMAC provisioning secret and isolated OVA sandbox audience. A successful commercial payment must be verified server-side before any signed company deliverables are issued. Missing OVA API connectivity, signing keys, payment secrets or PNG bank instructions must fail closed; they must not create a partial proposal or claim that a sandbox is ready.
