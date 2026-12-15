# Commercial blueprint lifecycle (ANERP Web Platform)

The Web Platform is the system of record for portal blueprint proposals, Super Admin review, commercial pricing, payment processing and customer deliverables. The client OVA does not manage the commercial proposal or payment queue.

## Client proposal
Authenticated company administrators and billing users fetch the published PNG blueprint catalogue from the ANERP runtime, edit the blueprint/organization JSON and submit a frozen snapshot. Each proposal records its company, blueprint/version, graph, module set and licensed user/branch/warehouse counts. Client identity and company ownership are derived from the portal session, never from request body fields.

## Super Admin quote
The Super Admin maintains global PGK prices for `base_license`, `user_seat`, `branch`, `warehouse` and `module:<code>`. Approving a proposal requires every relevant price to be active. A quote stores its itemized pricing snapshot, PGK subtotal, a 10% PNG GST amount rounded to the nearest toea, and PGK total. Catalogue rates are annual (12-month) prices; each line is prorated to the selected term in integer toea before GST. Changing catalogue prices later does not rewrite an approved proposal.

## Payment
PNG Bank EFT receipts are restricted to PDF, PNG and JPEG, size-limited, encrypted at rest and SHA-256 fingerprinted. Only a Super Admin can verify the uploaded proof and issue the artifacts. Stripe checkout uses PGK and the approved quote amount; the signed Stripe webhook is validated and idempotently matched against the proposal, checkout session, currency and paid amount before fulfillment. Redirects from the checkout browser are not proof of payment.

The remittance instruction fields are configured using server-only environment variables: `PNG_BANK_NAME`, `PNG_BANK_ACCOUNT_NAME`, `PNG_BANK_ACCOUNT_NUMBER`, and `PNG_BANK_BRANCH`.

## Deliverables
After verified payment the platform signs two independent RS256 envelopes with the configured `ANERP_LICENSE_PRIVATE_KEY`:
- `anerp-license.json` — company identity, expiry, PGK commercial snapshot and user/branch/warehouse/module entitlements.
- `anerp-blueprint-manifest.json` — approved PNG blueprint and organization graph, entitlement scope and statutory setup defaults.

The matching public key must be installed in the client OVA. The OVA verifies signatures and payload binding offline before applying either artifact. The manifest enables IRC SWT pending confirmation of the applicable current tax table; it carries the existing ANERP PNG superannuation baseline of 8.4% employer and 6% employee contributions with review required; audit retention remains a company-policy decision entered during first boot. GST is initialized to 10%.


## Preview environment verification — 15 December 2026

The isolated staging Neon branch `br-jolly-bread-bkybd8v4` now contains the commercial proposal, pricing and payment-event tables from migration `2026_12_13_000011_commercial_blueprint_proposals.sql`. The runtime role has the proposal/pricing read-write grants, payment-event read/insert grants and event sequence usage. The initial pricing catalogue has 15 rows: the company-wide OVA annual base licence is PGK 5,400; the listed standard modules, branches, warehouses and user seats start as included line items (PGK 0) and remain adjustable by the Super Admin.

The staging signer uses the encrypted `staging_entitlement_signing_key` record in `platform_settings`, not an environment variable containing a private key. It verifies the RSA-3072 public-key fingerprint before signing and only runs for the designated `feat/sandbox-session-lifecycle` Vercel Preview deployment. The OVA verifier uses `ANERP_LICENSE_KEY_ID` to select the matching envelope key ID; its production default remains `anerp-license-v1`, while the isolated staging OVA uses `anerp-license-staging-v1`. The staging fingerprint matches the pinned OVA staging public key.

## Browser test runner

The WEB Preview branch includes a pinned Playwright Test dependency, Chromium configuration, a protected route/API smoke suite and `scripts/setup-playwright-rocky.sh`. The OVA repository's Oracle workflow installs Chromium on the dedicated Rocky host and tests the protected WEB Preview through the existing GitHub Actions staging automation secret. The secret is passed only through the protected workflow process and the Vercel bypass header is limited to the exact ANERP preview hostname. The workflow does not disable Deployment Protection, modify Oracle application services, write to Neon, accept legal terms, issue licences or initiate payments.

The automated browser suite currently verifies that the Super Admin route is served by the application and redirects anonymous users to sign-in, and that both Super Admin queue/pricing APIs reject anonymous requests without exposing their data. It does not impersonate a Super Admin or perform a quote/payment/fulfilment transaction; those actions require an authorized test login and must not use the real customer payment path.

## Remaining external service configuration

The client portal's blueprint catalogue and submission API require `ANERP_API_BASE_URL` to point to the live OVA HTTPS API. The Oracle app release remains staged and application services have not been started, so the OVA validation API is not yet available for end-to-end proposal submission. PNG EFT cannot be enabled until the actual remittance bank name, account name, account number and branch are configured. Stripe checkout remains dependent on separately configured Stripe keys and webhook verification. These integrations fail closed rather than simulating a successful payment.
