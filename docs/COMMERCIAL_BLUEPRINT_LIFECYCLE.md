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
