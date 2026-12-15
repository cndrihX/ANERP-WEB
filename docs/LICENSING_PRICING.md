# ANERP OVA subscription pricing

**Effective date:** 15 December 2026  
**Currency:** Papua New Guinea kina (PGK)  
**Billing unit:** one company-wide OVA subscription

## Published subscription prices

| Plan | Term | Total price | Average per month |
|---|---:|---:|---:|
| ANERP OVA Quarterly | 3 months | PGK 1,499.00 | PGK 499.67 |
| ANERP OVA Half-Year | 6 months | PGK 2,850.00 | PGK 475.00 |
| ANERP OVA Annual | 12 months | PGK 5,400.00 | PGK 450.00 |

The longer terms provide a modest commitment discount against the quarterly rate. Prices are stored in `license_plans.price` with `license_plans.currency='PGK'`.

Each subscription is issued to one customer company. The company-wide licence record covers that company's registered active operating locations; it is not a separate licence purchase for each branch. The current product description and licensing API govern the precise subscription entitlement.

## Scope and exclusions

These are the base ANERP OVA subscription licence prices. A customer-specific company blueprint, blueprint design/customisation, data migration, implementation, training, hardware, travel and third-party services are separate commercial scope items unless a written proposal expressly bundles them.

Do not assume GST or other tax treatment from the catalogue values. Finance/statutory review must determine whether tax applies and how it is shown on customer invoices before commercial launch.

## Payment handling

The PGK list price is configured. The PayPal-specific amount remains unset; keep PayPal checkout unavailable for these plans until the PayPal amount, settlement currency, conversion policy and fees are explicitly configured and verified. Do not derive a customer charge from a live FX quote at checkout. Stripe and bank-deposit readiness are separate gateway/configuration checks.

## Pricing rationale

These figures position ANERP between local accounting/ERP subscription options and larger enterprise packages, while recognising that ANERP is a self-hosted company-wide ERP appliance rather than a narrow single-function accounting tool. Public PNG reference points include:

- HelloBooks lists PGK 322/month for Business and PGK 800/month for Scale: https://hellobooks.ai/pg
- PNG Tax lists PGK 299/month for Business: https://taxpng.com/pricing
- BukMasta lists Enterprise at PGK 450 per fortnight: https://bukmasta.com/

These products are not feature-for-feature equivalents; the figures are market context, not a direct price comparison or evidence of ANERP customer willingness to pay. Revisit the rates after the first several customer deployments and actual support/hosting costs are known.

## Operational source of truth

- Runtime catalogue: `public.license_plans`
- Platform Super Admin management: `/platform/plans`
- Public plan response: `GET /api/licensing/plans`
- Idempotent SQL deployment: `sql/migrations/2026_12_15_000012_license_catalog_pricing_and_audit_sequence.sql`

The same PGK values have been applied to the current Neon Preview and Production branches. The migration keeps newly provisioned environments aligned. The audit-sequence grant in that migration fixes the verified licence-issuance failure: the web runtime role had INSERT permission on `platform_audit_log` but lacked USAGE/SELECT on `platform_audit_log_id_seq`.
