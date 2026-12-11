# ANERP Web release readiness — 11 December 2026

## Current source state

- Canonical central platform/evaluation repository: `cndrihX/ANERP-WEB`.
- The live customer ERP remains the customer-owned Laravel OVA in `cndrihX/ANERP`; this Next.js application is not a hosted operational ERP.
- The evaluation tenant is synthetic Kumul Trade & Logistics data. Its workflow ledger is isolated from customer operational ledgers.
- Evaluation administrator (`evaluation_admin`) remains read-only. Staff actions remain role-checked and are written only to the isolated demo action ledger.

## Latest merged dashboard/table work

- Shared demo tables support keyword search, status/context/date filters, sorting, pagination and filtered CSV export.
- Advanced query builder supports multiple AND-combined conditions over role-visible columns.
- Dashboard recent invoice/activity explorer supports search, date range, pagination and CSV export.
- Sensitive invoice balances are only selected/rendered/exported for roles with the existing sensitive-data permission.
- Navigation button shadow correction is merged.
- The Web Platform GitHub Actions workflow passed for main commit `106ef1992c97b7aba11f2e72b88c3f32ecdd6426`.

## Important implementation boundary

The evaluation workflow API passes the authenticated session's company/user identifiers to the database function. The database function verifies that the supplied actor is an active member of the fixed demo company and re-evaluates role/action permissions. This is an application-controlled service-role boundary; it is not a customer OVA identity provider and must not be reused as one.

Merchandising is now implemented and merged into ANERP OVA main (c3baad208863d19ffef3aaf09c07188bafacbc43) and mirrored here with a synthetic campaign register, role-authorised create/submit/approve/reject/activate actions, HOD/Manager/Staff demo accounts and a scoped audit view. The OVA is the operational implementation; this Web module uses only the isolated demo action ledger. The database migration and seed were exercised on a temporary Neon branch, including the read-only application role, independent approval and evaluation-admin write denial.

## Deployment state

The Vercel project `anerp-preview` did not produce a Preview deployment for main commit `106ef1992c97b7aba11f2e72b88c3f32ecdd6426`. Vercel reported the account's daily deployment rate limit (`api-deployments-free-per-day`). A successful GitHub workflow is not proof of a Vercel deployment or a hosted browser acceptance test.

## Remaining Web acceptance

1. Obtain a Vercel Preview deployment with READY status and test it in a browser.
2. Validate login, audience separation, expiry, and all role/submodule combinations against the hosted evaluation database.
3. Verify the evaluation seed data in the target database, including the administrator's read-only restriction and staff role/action coverage.
4. Complete security review of the authenticated actor boundary and all database functions/API mutations.
5. Confirm Web demo parity against the OVA catalogue without claiming that synthetic fixture data is live OVA data.

## Release rule

Do not label this Web project as a production ERP or mark hosted acceptance complete until the relevant deployment and role-based browser test evidence is attached. The customer OVA remains the sole operational ERP runtime.


## Merchandising evaluation rollout

See MERCHANDISING_EVALUATION.md for the three evaluation accounts, workflow, migration/seed order and test evidence. The target Neon database remains the isolated anerрp-demo project; no operational OVA data is used.
