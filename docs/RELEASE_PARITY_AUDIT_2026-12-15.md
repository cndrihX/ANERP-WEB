# ANERP-WEB parity and production readiness audit

**Audit date:** 2026-12-15  
**Scope:** Read-only repository, CI, OVA licensing configuration and Vercel project inspection.  
**Repositories:** `cndrihX/ANERP` (OVA) and `cndrihX/ANERP-WEB` (online platform).  
**No production deployment, alias change, preview deletion, database migration or secret change was performed.**

## Executive result

The ANERP-WEB repository is the correct, more complete online platform implementation. It must remain a separate application from the OVA. Its evaluation dashboard is a synthetic, read-only representation of OVA module structure and permissions; it is not a hosted copy of the customer's operational ERP.

The next release is **not yet approved for production promotion**. There are outstanding release blockers in the Vercel project state, current production deployment evidence, and the licensing URL configuration.

## Repository and source-of-truth findings

- OVA default branch: `main`, inspected at `2a72122efbf0612866bd4a6f1476a50a44091ba3`.
- Web platform default branch: `main`, inspected at `1f882bbce2ab077039b7ef3332a62c714025d2a9`.
- OVA executable module catalogue: `app/Support/CompanyModuleCatalog.php`.
- Web parity manifest: `lib/ova-demo-catalog.json`.
- The manifest currently records source commit `a9b3a979dba81bea8db502eadc939710edb2d45b`. The OVA catalogue file has changed since that commit, but a direct comparison confirmed the complete `CompanyModuleCatalog::all()` method (the actual module/submodule catalogue) is byte-for-byte identical at the inspected old and current revisions. The later changes in that PHP file add dedicated-controller guard metadata outside the catalogue method.
- The Web repository includes a parity script, `scripts/check-ova-demo-parity.mjs`, and CI workflow `.github/workflows/web-platform.yml`. The script checks the manifest against navigation, permissions, fixtures, Finance workspace panels, evaluation roles, workflow-ledger safeguards, Merchandising and scanner contracts. It is a source-level contract check, not proof that every UI route and workflow was exercised in a browser or against the live platform database.
- The Web main branch contains dedicated platform-super-admin routes, client portal routes, licensing APIs, payment webhooks, support routes, evaluation dashboard routes, mobile scanner routes and separate role/access components. This is materially broader than the older `ANERP/web-preview` snapshot. Do not replace the standalone Web application with the old preview directory.
- Exact source comparison: the current OVA catalogue contains 55 submodule declarations but only 54 unique module/submodule pairs because `merchandising/campaigns` is declared twice (once before Finance and again in its normal module position). The Web manifest contains all 54 unique pairs exactly once. This duplicate declaration should be corrected in the OVA source in a separately tested change, and the README's older 52-submodule count should be updated to the verified unique count of 54. Do not silently remove or rename any business module while doing so.

## Current Vercel project findings

Project: `anerp-web` in the connected `fcaspern1@gmail.com` Vercel workspace.

- Project ID: `prj_fbNnTM0RJODJyYNs85DISrLg6VND`.
- Framework: Next.js.
- Verified project domain: `anerp-web.vercel.app`.
- Project reports `live: false`.
- SSO protection is enabled for all deployments except custom domains.
- The latest deployment is READY, but its Git branch is `feat/sandbox-session-lifecycle`, commit `41f1bc8715b5c350f59a125248332422f49be118`; its Vercel target is null (not marked Production).
- The latest successful Web Platform GitHub Actions run is also on `feat/sandbox-session-lifecycle`, not `main`. There is no current successful main-branch workflow run in the inspected recent run list.
- A verified production-domain attachment does not by itself prove that the domain serves a healthy Production deployment. Confirm the project Git connection, production branch, root directory, environment configuration and current production alias before promotion.
- Do not delete preview deployments/aliases until the main-branch Production deployment has passed route and licensing smoke tests.

## Licensing endpoint blocker

The OVA's `config/anerp.php` currently defaults `ANERP_LICENSE_URL` to:

`https://anerp-preview.vercel.app`

The Web platform's `lib/licensing.ts` also falls back to `https://anerp-preview.vercel.app` for the entitlement issuer when `NEXT_PUBLIC_SITE_URL` is absent.

The intended current production base is:

`https://anerp-web.vercel.app`

The OVA endpoint and Web entitlement issuer must be made consistent and independently configurable. The final design should include validated HTTPS URLs for the public platform base, licensing API base and entitlement issuer, with a controlled super-admin setting and an auditable change. The OVA should continue to use its environment-level override (`ANERP_LICENSE_URL`) as a secure deployment override/fallback; the web platform must not be able to redirect existing OVA installations to an arbitrary untrusted issuer without a deliberate trust/key-rotation process.

## Release gates still required

1. Reconcile the OVA manifest source metadata and documented submodule count; run the actual parity script against the current `main` source and verify exact module/submodule pairs.
2. Review platform super-admin API authorization, bootstrap, company/licence/plan/payment/support/team/settings flows, audit trail and server-side role enforcement.
3. Review client portal tenant isolation, company user management, checkout, webhook verification, receipts and license-key retrieval.
4. Exercise all evaluation module routes, submodule drill-downs, role visibility, sensitive-field filtering and read-only database/action-ledger boundaries.
5. Add/verify dynamic, validated platform/licensing URL settings and the OVA endpoint override; test activation, validation and signed entitlement issuer/audience/signature checks end-to-end.
6. Run Web main-branch CI/build and database-backed tests using isolated test credentials; inspect actual job logs and schema compatibility.
7. Verify Vercel project settings, environment variables, production branch/root directory, and a successful Production deployment from the audited `main` SHA.
8. Smoke-test the production domain and all public/authenticated route families. Only then remove obsolete preview aliases and verify the production hostname remains healthy.

## Safety boundary

- Never connect the Web preview/demo database to customer OVA operational data.
- Keep customer GL, inventory, procurement, sales/POS, HR and payroll ledgers inside each customer's OVA.
- Keep evaluation records synthetic and read-only except for the explicitly isolated demo workflow ledger.
- Do not expose signing keys, payment secrets, database credentials or activation secrets to browser responses.
- Do not claim production readiness based only on a READY preview deployment or source-level parity script.
