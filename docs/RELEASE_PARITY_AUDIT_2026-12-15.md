# ANERP-WEB parity and production readiness audit

**Audit date:** 2026-12-15  
**Repositories:** `cndrihX/ANERP` (OVA) and `cndrihX/ANERP-WEB` (online platform).  
**Current release posture:** Web CI/build is green and a main-branch Production deployment is READY. Firecrawl browser acceptance has now authenticated the read-only evaluation administrator and exercised the OVA-aligned dashboard route set. Super Admin/customer-portal authenticated workflows, OVA-side issuer migration, real activation/validation and preview-alias cleanup remain outstanding.

## Executive result

The standalone ANERP-WEB application is the correct online platform. It remains separate from the customer OVA and must not host customer operational ledgers. The evaluation workspace uses a synthetic test tenant and a separate workflow-action ledger.

The Web repository now has stronger source-level parity checks, explicit Super Admin domain/licensing endpoint controls, Super Admin and portal access-contract checks, and an explicit Neon TLS mode. Its latest checked main-branch build passed. Vercel has a READY Production deployment from main and the canonical project domain is attached. Public Production route smoke checks passed, and a live Firecrawl browser session successfully signed in with the published synthetic read-only evaluation administrator and inspected the dashboard.

This is **not yet full end-to-end release certification**. The OVA source still has a duplicate catalogue declaration and an old default license URL. Authenticated browser workflows and a real OVA activation/validation cycle remain outstanding.

## Repository parity

- OVA `main`: `2a72122efbf0612866bd4a6f1476a50a44091ba3`.
- Web parity manifest `sourceCommit` now points to that exact OVA main commit.
- OVA executable catalogue: `app/Support/CompanyModuleCatalog.php`.
- Web manifest: `lib/ova-demo-catalog.json`.
- Web checker: `scripts/check-ova-demo-parity.mjs`.
- The manifest contains 11 unique module keys and 54 unique module/submodule pairs. CI rejects duplicate manifest keys and count drift. The Merchandising campaign record also declares its legacy view permission explicitly so the Web demo can continue using the existing OVA-compatible role grant.
- The OVA source still declares `merchandising/campaigns` twice: an older declaration before Finance and a newer declaration after Finance. The latter uses `crud.merchandising.campaigns.read` with `merchandising.view` as its legacy grant. The older declaration is the duplicate to remove; preserve the newer declaration and do not remove the business module.
- The Web README now states the verified 54 unique-pair count. The OVA source cleanup and a dedicated PHP duplicate-catalogue unit test have not yet been committed.

## Web engineering changes now on main

- `lib/ova-demo-catalog.json` is pinned to the current OVA main commit and contains the 54 unique pairs.
- `scripts/check-ova-demo-parity.mjs` checks the exact unique module/submodule counts, rejects duplicate manifest pairs and accepts only explicitly declared legacy view permissions.
- `lib/db.ts` normalizes Neon connection strings to explicit `sslmode=verify-full` when the URL omits SSL mode or uses legacy aliases. This addresses the recurring pg-connection-string TLS-mode warning without weakening certificate verification.
- `lib/licensing.ts` now defaults the entitlement issuer to `https://anerp-web.vercel.app`, not the old preview hostname.
- The Super Admin System Settings page has a Domain & endpoints section. It derives activation, validation, client portal, platform API, Stripe webhook and PayPal webhook URLs from one canonical HTTPS origin. Customer checkout success/cancel redirects use that configured origin. The API validates the origin, requires explicit confirmation before changing the signed OVA entitlement issuer, and writes an audit event. The UI instructs the administrator to update payment-provider webhook destinations after a domain change. The RSA signing key and pinned public-key trust are not rotated by this setting.
- Activation and validation sign new entitlements using the configured canonical issuer.
- New build checks cover the endpoint/issuer migration contract and platform/portal access boundaries.
- Unauthenticated visitors to `/portal` are routed to `/portal/signin`.

## Super Admin and customer portal review

Source review confirmed:
- Platform administration pages are restricted to `super_admin`; the support workspace uses the delegated `tickets.read` permission.
- The platform settings API checks the platform session and requires `super_admin` for both reads and writes.
- `getPortalUser()` rechecks the portal user, company membership, active company status and account update time against the database on each portal request.
- Portal API routes use `getPortalUser()` and carry a company scope. Company user management and billing actions also enforce their role boundaries.
- The Production Neon database contains the platform schema (48 public tables), a platform super-admin account, a demo tenant and a company-admin portal account. It is the isolated ANERP Web platform/evaluation database, not an OVA customer operational database.
- These are source and database-structure checks, not a substitute for live Super Admin/portal sign-in, delegated support workflows or cross-company isolation. The read-only demo administrator has since been authenticated in the live browser; that does not verify the platform or portal audiences.

## CI evidence

Latest completed Web main-branch workflow:
- Workflow run: `49314952517`.
- Commit: `e68e89348cc814c8b63314a836fc9911f7e8d497`.
- Result: **success**. This run includes the canonical payment-redirect change, company-wide licence terms migration and the endpoint/access contract checks.
- Steps: dependency installation, OVA parity check, TypeScript typecheck and build. The build script also runs the buyer-portal regression check, mobile-scanner contract check, platform endpoint contract check, platform/portal access-contract check and Next.js production build.
- The subsequent audit/README-only documentation commits do not alter application code. The latest checked Web main commit after the documentation refresh is 36853acdeb1602f1f78260fa6bc5137f187edef3; the deployed application code remains the tested e68e89348cc814c8b63314a836fc9911f7e8d497.

Earlier failed runs were caused by a malformed regex in the endpoint preview UI and a temporary mismatch between the OVA view permission and the Web demo's legacy grant. Both were corrected; later CI runs passed.

## Vercel Production status

Project: `anerp-web`, Primary workspace (`fcaspern1@gmail.com`).

- Project ID: `prj_fbNnTM0RJODJyYNs85DISrLg6VND`.
- Framework: Next.js; Production branch is deploying from `main`.
- Canonical domain: `anerp-web.vercel.app`, verified and attached.
- Latest Production deployment: `dpl_4QFzCLeiMEZzD7yq9nS5hKzuzrVw`, commit `208d8375ec4c3a794836271a448b9fc75670b232` (documentation-only follow-up to the tested application commit `e68e89348cc814c8b63314a836fc9911f7e8d497`), state **READY**, target **production**. Its aliases include `anerp-web.vercel.app`; a fresh alias lookup confirms the canonical hostname maps to this READY deployment.
- SSO protection is now scoped to Preview deployments. The Production Vercel domain is no longer behind Vercel SSO; the application's own platform, portal and demo authentication still apply.
- Production `NEXT_PUBLIC_SITE_URL` is configured as `https://anerp-web.vercel.app`.
- Vercel project metadata still reports `live: false` despite a READY Production deployment and attached canonical alias. Public route fetches confirm the canonical hostname is serving the application. Treat the metadata flag as an unresolved Vercel API discrepancy, not proof that the domain is down.
- Runtime errors from the previous deployment included repeated pg SSL-mode warnings. The explicit Neon SSL normalization is included in later main builds. The remaining warning group is attributed to the older deployment (last seen before the fix); no new warning was observed after the latest public smoke checks.
- After promotion, public Production smoke checks passed on the canonical alias for the home page, licensing terms, licensing plans, public runtime settings, demo sign-in, platform sign-in and customer portal sign-in. An unauthenticated request to `/platform` correctly redirected to `/platform-login`; `/portal` and `/dashboard` correctly required authentication. Unauthenticated API probes returned the expected denials: portal overview `401`, platform settings and companies `403`, demo workflow actions `401`, and demo scanner test `401`. The public runtime-settings response exposed only safe website/auth/verification fields. The authenticated read-only evaluation administrator was subsequently signed in through Firecrawl. The dashboard shell and full sidebar hierarchy rendered; a browser sweep attempted the 41 OVA-aligned company, inventory, procurement, finance, merchandising, sales, HR, payroll, reporting and integration routes. Captured pages included Users & memberships, Supplier credit notes, Banking & reconciliation and Foreign exchange rates with their tables and filters. The long browser output was truncated, so this is recorded as a successful representative route sweep rather than a certified pass for every route. Super Admin, delegated support, customer portal and cross-company isolation still have no authenticated browser evidence.

## Firecrawl live-browser acceptance — 2026-12-15

- The public Production route sweep returned HTTP 200 for the homepage, licensing terms, licensing plans, public runtime settings, demo sign-in, platform sign-in and customer portal sign-in. Protected page requests redirected to their correct sign-in routes: `/platform` → `/platform-login`, `/portal` → `/portal/signin`, `/dashboard` → `/demo/signin`.
- Unauthenticated navigation correctly redirected /platform to /platform-login, /portal to /portal/signin and /dashboard to /demo/signin.
- Unauthenticated API checks returned the expected authorization results: portal overview 401; platform settings and companies 403; demo workflow actions and scanner test 401.
- The public runtime settings response reports credentials enabled, social login disabled and Turnstile verification disabled; no secret values are returned.
- A live Firecrawl browser session successfully authenticated as the published evaluation_admin synthetic account. Its dashboard loaded with the complete OVA-aligned sidebar, including Company Administration, Inventory, Procurement, Finance, Merchandising, Sales, HR, Payroll, Reporting and Integrations. The account is read-only.
- A read-only route sweep attempted 41 OVA-aligned submodule routes. Captured pages showed populated, working tables and filters on Users & memberships, Supplier credit notes, Banking & reconciliation and Foreign exchange rates. The Firecrawl result was very long and truncated, so no claim is made that every one of the 41 routes has a fully certified pass.
- The public evaluation account's production database row was read-checked: active user, active membership, active synthetic company, valid expiry and password hash matching the published seed. The password itself was not exposed in the audit. One successful browser sign-in confirms the demo authentication path is operational.
- Attempts to use saved browser profiles for platform administration did not find an authenticated Super Admin or customer-portal session. No platform or portal credentials were guessed, reset or exposed. Their authenticated workflows and cross-company isolation remain release gates.
- No demo workflow action, export, payment, approval, posting or business-data mutation was performed during browser acceptance.
### Preview URL and alias cleanup

- `anerp-preview.vercel.app` is not attached to the current `anerp-web` Vercel project; Vercel alias lookup returned 404 Not Found and a live Firecrawl fetch returned `404 DEPLOYMENT_NOT_FOUND`. No separate `anerp-preview` project exists in the Primary workspace.
- The project still has historical feature-branch aliases, including the protected `anerp-web-git-feat-sandbox-session-lifecycle-casndrih.vercel.app` preview alias.
- No preview aliases were deleted. Keep them until the canonical Production hostname and authenticated route families pass live smoke tests, then remove only the obsolete aliases that are confirmed no longer needed. Do not delete the staging branch or its isolated database as part of alias cleanup.

## Licensing URL and OVA migration blocker

- OVA `config/anerp.php` still defaults `ANERP_LICENSE_URL` to `https://anerp-preview.vercel.app`. Its environment-level override remains supported.
- Web entitlement issuer fallback now defaults to `https://anerp-web.vercel.app`; Production environment `NEXT_PUBLIC_SITE_URL` is also canonical.
- The Super Admin Domain & endpoints setting changes the issuer on newly signed entitlements. Every installed OVA must use the exact same `ANERP_LICENSE_URL` before its next validation. The UI requires explicit confirmation and logs the change.
- No OVA endpoint change or activation/validation transaction was performed. The OVA repository's `AGENTS.md` requires Composer and Laravel Boost setup before application changes. PHP 8.4 is available in the working runtime, but Composer is absent and outbound DNS/network access is unavailable, so the required Boost installation and subsequent OVA PHP test run could not be performed. Do not bypass that repository prerequisite.
- Vercel contains sensitive environment-variable entries for the licensing/signing services, but their values were not read or exposed. Presence in the environment list is not proof that an actual activation flow succeeds.
- Production `terms_documents` now publishes EULA and service terms version `2026-12-15`, and the public terms API returns the company-wide subscription wording. A cached response briefly showed the older terms; a cache-busting request confirmed the current published version.
- The Production database currently has no active license rows, so a real activation/refresh and issuer/audience/signature acceptance test remains outstanding.
- The public plans endpoint currently returns three plans with no configured price values. Bank deposit is enabled; Stripe and PayPal are disabled in public runtime settings. This is a business/payment-configuration gate before accepting live online payments.

## Remaining release gates

1. Complete the required Composer/Laravel Boost setup in an environment with package access. Then remove the older duplicate OVA `merchandising/campaigns` declaration, add a PHP unit test rejecting duplicate module/submodule keys, update the OVA `ANERP_LICENSE_URL` default to `https://anerp-web.vercel.app`, and run the relevant PHP test suite.
2. Confirm the deployed OVA installation's `ANERP_LICENSE_URL` matches the canonical Production origin. Keep its override available for future domain changes.
3. Complete authenticated browser acceptance for platform Super Admin sign-in/dashboard/settings, delegated support access and customer portal sign-in/dashboard. Extend the already-successful read-only evaluation-admin route sweep with role-specific staff permissions and cross-company isolation.
4. Exercise an actual isolated OVA activation and subsequent validation. Verify the signed entitlement issuer, audience, signature and key trust end-to-end.
5. Verify the latest Production deployment remains healthy after live smoke tests. Then remove obsolete feature-branch preview aliases; the old `anerp-preview.vercel.app` alias is already absent from this project.
6. Reconcile the Vercel `live: false` metadata flag with the READY Production deployment and canonical alias.

## Safety boundary

- Never connect the Web preview/demo database to customer OVA operational data.
- Keep customer GL, inventory, procurement, sales/POS, HR and payroll ledgers inside each customer's OVA.
- Keep evaluation records synthetic and read-only except for the explicitly isolated demo workflow ledger.
- Never expose signing keys, payment secrets, database credentials or activation secrets to browser responses.
- Do not claim release certification based only on source-level checks or a READY Vercel deployment.
