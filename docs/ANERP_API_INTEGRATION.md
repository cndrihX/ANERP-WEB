# ANERP-WEB integration

ANERP-WEB is a server-side consumer of ANERP's versioned API. The first integration surface is the read-only PNG blueprint catalogue:

- `GET /api/v1/blueprints`
- `GET /api/v1/blueprints/{BLUEPRINT_CODE}`

Configure `ANERP_API_BASE_URL` in the ANERP-WEB server environment. Do not expose the ANERP base URL or any future service credential through a `NEXT_PUBLIC_*` variable.

The Next.js API client is server-only, uses uncached requests for fresh catalogue state, applies a 12-second timeout and returns typed contract objects. ANERP remains authoritative for graph validation, tenant provisioning, permissions, proposal states, licensing and compilation.

The blueprint pages are read-only in this first integration increment. They do not create a sandbox or claim that a preview is ready.
