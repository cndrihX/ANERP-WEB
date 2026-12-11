# ANERP Web Platform

The ANERP Web Platform is the central online account, licensing, customer-service and product-evaluation layer for ANERP. It is a standalone **Next.js 16 / React 19 application deployed to Vercel**.

- **Production website:** https://anerp-preview.vercel.app
- **Canonical source:** [casndrih/ANERP-Web](https://github.com/casndrih/ANERP-Web) — `main`
- **On-premises ERP / OVA source:** [casndrih/ANERP](https://github.com/casndrih/ANERP)
- **Current Vercel owner:** `cndrih3@gmail.com`
- **Application stack:** Next.js, React, TypeScript, NextAuth credentials authentication, PostgreSQL (Neon for the central platform database), Tailwind CSS and Flowbite.

> **Product boundary:** ANERP is currently an on-premises ERP product. Production ERP is installed on the customer's own VMware ESXi infrastructure from an OVA. The website is not a hosted ERP and the evaluation dashboard is not a cloud trial ERP. A hosted/cloud ERP edition is a future product direction only.

## 1. Two separate products and data planes

The web and OVA repositories share product terminology, navigation patterns, design tokens and representative workflows. They do **not** share a production ERP database or runtime.

```mermaid
flowchart TB
  subgraph Online["ANERP Web Platform — Vercel"]
    Browser["Customer / staff browser"]
    Next["Next.js web application"]
    Central[("Central platform database")]
    Browser --> Next
    Next --> Central
    Central --- Meta["Platform identities, company onboarding metadata, TIN/document verification metadata, company-wide subscriptions, payments, support, notifications, evaluation access and audit"]
  end
  subgraph OnPrem["Customer-owned infrastructure — VMware ESXi"]
    OVA["ANERP OVA · Laravel application"]
    Local[("Local PostgreSQL database")]
    OVA --> Local
    Local --- Ops["Finance, inventory, procurement, sales, HR, payroll and operational records"]
  end
  Next -. "Licence registration, activation and entitlement validation only" .-> OVA
```

**Online platform data:** platform user identities and permissions; customer/client portal identities; company registration and contact metadata; TIN and document verification metadata; operating branch metadata and company-wide licences (with historic branch-scoped licences retained until expiry); payment and receipt metadata; support tickets and service history; notifications; synthetic evaluation accounts; and platform audit records.

**On-premises OVA data:** each customer's operational general ledger, inventory ledger, procurement, purchasing, sales/POS, accounts payable/receivable, employee records, HR, payroll, payslips and other company operating transactions. These remain in the customer's local database.

The OVA contacts the central licensing service for registration/activation and periodic signed-entitlement validation. That integration does not make the OVA's operational database a cloud database.

Read the detailed [product deployment boundaries](docs/PRODUCT_DEPLOYMENT_BOUNDARIES.md) and [platform architecture](docs/WEB_PLATFORM.md).

## 2. Online route map and account audiences

Every account type has a distinct sign-in surface and an audience-specific session. Do not treat these routes as one shared ERP login.

| Route | Audience | Destination / purpose |
|---|---|---|
| `/` | Public | Product information, licensing overview and navigation |
| `/platform-login` | ANERP platform staff | Sign in to `/platform` |
| `/platform` | Super-admin and authorised support sub-admins | Central company/company onboarding, company-wide subscriptions, plans, payment review, evaluation approval and support |
| `/portal/signin` | Company buyer/client | Sign in to `/portal` |
| `/portal` | Company portal administrator and authorised portal users | Company-wide subscription, licence status, activation key, payments, receipts, tickets and notification preferences |
| `/demo/request-access` | Prospective evaluator | Request time-limited read-only demo access |
| `/demo/signin` | Approved evaluator | Sign in to the synthetic `/dashboard` workspace |
| `/dashboard` | Approved demo users only | Read-only demonstration of the OVA user experience and synthetic workflows |
| `/request-access` | Prospective client | Request company onboarding and an OVA company subscription |

The legacy `/signin` route is a compatibility redirect. Platform administrators, client portal users and demo users must not be able to enter another audience's protected workspace simply because they hold a valid session for their own audience.

## 3. Production capability status (verified 9 December 2026)

The following status was read from the production platform API during the documentation and browser verification:

| Capability | Verified state |
|---|---|
| OVA licence terms | Public terms endpoint responds with version `2026-12-09`; EULA, privacy and service terms are required for activation |
| Subscription plans | Quarterly (3 months), Half-Year (6 months) and Annual (12 months) are returned |
| Published plan prices | **Not configured**; the API currently returns `price: null` for all three plans |
| Bank deposit | Enabled; uploaded receipts require authorised manual review |
| Stripe | Disabled until the merchant account and signed webhook configuration are supplied |
| PayPal | Disabled until the merchant account and signed webhook configuration are supplied |
| Platform administration API | Anonymous access rejected with HTTP 403 |
| Client portal overview API | Anonymous access rejected with HTTP 401 |

Do not advertise a numeric subscription price or tell a customer that Stripe/PayPal checkout is available until a platform super-admin has configured and verified the relevant settings. The plan endpoints and legal terms are reachable; this does not mean that a payment has been accepted or a licence has been issued. Payment approval must remain auditable and must come from an authorised administrator or a verified provider webhook.

## 4. Test and QA accounts

The credentials below are **synthetic QA accounts** for the private test environment. They are not customer accounts, do not identify registered PNG businesses and must not be used for real business transactions. Keep this section in the private repository; do not copy it into public marketing material.

### Read-only evaluation company

| Field | QA value |
|---|---|
| Company | Kumul Trade & Logistics |
| Legal name | Kumul Trade & Logistics Limited |
| Demo slug | `kumul-trade-demo` |
| Currency / country | PGK / PG |
| Time zone | `Pacific/Port_Moresby` |
| Data classification | Synthetic demo data; read-only |

**Demo owner / administrator**
- Sign-in: `/demo/signin`
- Email: `demo.admin@anerp.test`
- Password: `ANERP-QA-DemoAdmin-_s0#dDgv=B1EkC^izHF2ie`
- Demo role: `owner` (read-only evaluation; not a platform super-admin)

**Demo employee**
- Sign-in: `/demo/signin`
- Email: `demo.employee@anerp.test`
- Password: `ANERP-QA-DemoEmployee-e-IFTfk$aaZ9+TBtBh5JbJ`
- Demo role: `employee` (read-only evaluation)

The demo tenant and both users were checked in the central database. The application also re-checks that a demo user is still an active member of an active demo company before serving the dashboard. Evaluation accounts created through the request/review workflow have an approved expiry.

### Synthetic customer / client portal account

| Field | QA value |
|---|---|
| Synthetic company | ANERP QA Test Company |
| Legal name | ANERP QA Test Company Limited |
| Synthetic branch | QA Test Branch |
| Branch code | `QA-LAE` |
| Portal role | `company_admin` |
| Data classification | Synthetic QA only |

- Sign-in: `/portal/signin`
- Email: `qa.portal@anerp.test`
- Password: `ANERP-QA-Portal-ofEkz7In_W*_9A#hGLsmqa`

The portal company uses explicit placeholder registration and TIN values marked as QA-only; they are **not** valid company registration details, a valid PNG TIN, or proof of registration. Do not submit real payments, receipts, customer documents or production data using this account.

### Platform super-admin and support sub-admin accounts

There is **no built-in or shared default platform super-admin password**. The platform administrator is not the demo owner and is not the client portal company administrator.

The initial super-admin is created through the one-time, email-bound `/platform-bootstrap` invitation flow. The invitation is single-use, expires, and is restricted to the authorised email address. The authorised platform owner is `cndrih3@gmail.com`; the owner must complete the issued invitation and choose a unique password of at least 14 characters. The password and invitation token are intentionally not stored in this README or in Git. Store the chosen password in an approved password manager.

At the time this README was prepared, the database contained no active `platform_users` record. Therefore **do not treat a platform super-admin account as provisioned until the owner has completed the bootstrap flow and a successful sign-in has been verified**. The super-admin creates any additional support sub-admin accounts and grants only the specific ticket/support permissions required.

### Local OVA Company Admin

The on-premises OVA creates the first local Company Admin during the licensed installation bootstrap. The installer prompts the authorised operator to supply that user's identity and password. There is no shared default OVA administrator login and none of the website QA passwords above is an OVA login.

## 5. Central configuration and secrets

Use `.env.example` as the variable-name template for local development. Production values are configured in Vercel Project Settings → Environment Variables. Do not commit `.env.local`, database URLs, access tokens, signing keys, receipt-encryption keys, authentication secrets or payment-provider secrets.

Key configuration includes:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Central platform PostgreSQL connection string |
| `AUTH_SECRET` | NextAuth session/JWT signing secret |
| `AUTH_TRUST_HOST` | Trust the configured reverse-proxy host |
| `DEMO_COMPANY_SLUG` | Synthetic demo tenant slug |
| `DEMO_ADMIN_EMAIL` / `DEMO_PASSWORD_HASH` | Demo owner identity and password hash |
| `DEMO_EMPLOYEE_EMAIL` / `DEMO_EMPLOYEE_PASSWORD_HASH` | Demo employee identity and password hash |
| `ANERP_LICENSE_ENCRYPTION_KEY` | AES-256-GCM key for platform activation secrets |
| `ANERP_LICENSE_PRIVATE_KEY` | RS256 signing key for OVA entitlements |
| `ANERP_LICENSE_HASH_SECRET` | HMAC key for one-way lookup hashes |
| `ANERP_RECEIPT_ENCRYPTION_KEY` | AES-256-GCM receipt encryption key |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional Google OAuth for demo sign-in |
| `AUTH_LINKEDIN_ID` / `AUTH_LINKEDIN_SECRET` | Optional LinkedIn OAuth for demo sign-in |

The four ANERP licensing/receipt secrets and `AUTH_SECRET` must remain sensitive. The private signing key must never appear in the OVA repository; only the matching public verification key belongs in the OVA source. Rotating encryption, lookup or signing keys is a coordinated migration: it can make previously encrypted records, stored lookup hashes or existing OVA installations incompatible. Follow a documented migration and backup plan before rotating production values.

## 6. Development

**Requirements:** Node.js 22, npm and a PostgreSQL database with the platform schema applied.

```bash
cp .env.example .env.local
# Set DATABASE_URL and AUTH_SECRET in .env.local.
npm install
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm run build
```

The project scripts are defined in `package.json`. GitHub Actions runs the platform type-check and production build on repository changes. The production source directory is the repository root.

## 7. Browser and release verification

The public production smoke test performed in a real browser verified:
- The homepage loads at the production hostname.
- `/demo/signin`, `/demo/request-access`, `/platform-login`, `/portal/signin` and `/request-access` render with their expected headings and forms.
- No broken public links, desktop horizontal overflow or visible console/network errors were observed in the smoke-test run.
- The homepage's mobile navigation toggle is present with an accessible label and is hidden at desktop widths. The browser tool could not resize its viewport to 390px, so opening/closing the menu on a narrow physical viewport remains a manual responsive QA check.

No login form was submitted during the public smoke test. The synthetic QA password hashes were checked against the password verifier's PBKDF2-SHA512 format and the corresponding database accounts exist, but end-to-end credentialed sign-in has not yet been certified in the browser. The platform super-admin bootstrap also remains owner-completed; do not claim it is tested until a successful sign-in is recorded.

Before release, verify the protected route guards, role boundaries, demo read-only behavior, client portal company scoping, API permission checks, payment-webhook signature handling and signed OVA entitlement round-trip. CI passing is not a substitute for security review, real payment-provider certification or OVA installation testing.

## 8. Deployment and ownership

Vercel project `anerp-preview` is connected to `casndrih/ANERP-Web` and deploys from `main`. The original production hostname is `https://anerp-preview.vercel.app`. Review the Vercel production deployment after each main-branch change, then run the public and protected-route smoke tests before announcing the release.

The OVA application and installer are maintained independently in [casndrih/ANERP](https://github.com/casndrih/ANERP). A web-platform release must not silently change the OVA's local schema or move customer operational records into the central platform.

## 9. Security and QA hygiene

- Use only the synthetic accounts above for demonstrations and test runs.
- Rotate the documented QA passwords if this private repository is shared beyond its authorised maintainers or after a QA cycle.
- Keep super-admin passwords and one-time bootstrap invitations out of Git, chat logs and application source.
- Never use a demo or portal account to hold real company records or production payment data.
- Keep central platform DB credentials server-side; never expose them through `NEXT_PUBLIC_*` variables or client bundles.
- Review audit records and access logs during QA, and remove or expire test users/companies when the QA cycle ends.
- Preserve the data-plane separation: only licences, company/branch metadata and necessary entitlement state cross the Vercel/OVA boundary.
