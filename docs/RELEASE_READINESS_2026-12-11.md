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

Merchandising is implemented and registered in ANERP OVA main (latest OVA commit a9b3a979dba81bea8db502eadc939710edb2d45b; workflow implementation c3baad208863d19ffef3aaf09c07188bafacbc43) and mirrored here with a synthetic campaign register, role-authorised create/submit/approve/reject/activate/complete actions, HOD/Manager/Staff demo accounts, a scoped audit view and explicit OVA/Web catalogue parity checks. The OVA is the operational implementation; this Web module uses only the isolated demo action ledger. The database migration and seed are applied on the isolated `anerpdemo` production branch. The follow-up dual-grant migration was applied and verified: the read-only application role retains EXECUTE, the database function requires both Merchandising approval grants, a manager approval attempt is denied with SQLSTATE 42501, and a rollback-only staff → HOD approval → manager activation/completion workflow passed without retaining test rows.

## Deployment state

The Vercel project `anerp-preview` has no Preview deployment for latest main commit `980d91181feb0a4dbd346a7c8d60401f7d4abbf6` (the latest feature code commit is `a9b659e7cbca51cd5662651a79280542b063c66a`; the later commits update release evidence only). Both the GitHub-triggered and manually requested deployment attempts were blocked by Vercel's daily deployment quota (`api-deployments-free-per-day`, retry after 24 hours). A successful GitHub workflow is not proof of a Vercel deployment or a hosted browser acceptance test.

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
