# ANERP Web — Merchandising evaluation module

## Purpose and boundary
This is a synthetic evaluation view for the Kumul Trade & Logistics demo company. It does not write to the customer OVA, inventory, product base prices or operational ledgers. In the operational OVA, activated campaigns also price eligible sales orders and retain the campaign reference on customer-invoice lines; the Web demo demonstrates the role workflow and synthetic audit ledger only.

## Evaluation roles
- merchandising.hod@anerp.test — Merchandising HOD; campaign approval/rejection and management.
- merchandising.manager@anerp.test — creates/submits and activates approved campaigns.
- merchandising.staff@anerp.test — creates/submits campaign drafts.
- All use the existing published evaluation-only staff password from the demo access instructions.
- evaluation.admin@anerp.test remains read-only.

## Workflow
Synthetic campaigns use the shared demo action ledger with draft → submitted → approved/rejected → posted (active) → completed transitions. The API takes company and actor IDs only from the signed server-side NextAuth session; it does not accept an actor ID in the request body. PostgreSQL rechecks the fixed demo-company slug, active membership, both `merchandising.approve` and protected `approval.manage.merchandising` grants, per-user deny overrides and separation of duties. The server connects with the read-only application role, which has SELECT plus EXECUTE on the narrowly scoped workflow function, not direct table-write privileges. Approval and activation are distinct actions; a creator cannot approve or activate their own campaign.

The read-only campaign register fixture shows seasonal, promotion, clearance and product-launch examples with PGK budgets, discount percentages, date windows and assortment counts. New demo actions are synthetic ledger records and are visibly separate from the operational OVA tables.

## Database rollout
The `000006` Merchandising workflow migration and staff seed are already installed on the isolated `anerpdemo` production branch. The follow-up `000007` dual-grant approval migration was applied to that branch after PR #14 merged. The follow-up migration hardens the database function so approval/rejection requires both the Merchandising approval permission and the protected department approval grant. The migration grants execution of the narrowly scoped SECURITY DEFINER function to anerp_web_readonly; it does not grant that role direct table writes. The seed is idempotent and adds three demo memberships, employee records and one submitted sample campaign.

## Acceptance evidence
The production branch has three active Merchandising staff memberships, employee records and the submitted starter campaign. The read-only application role retains EXECUTE on the scoped function and no direct table-write grant. After applying `000007`, a database inspection confirmed both approval grants are enforced and the department-level deny override is honoured. A manager approval attempt was rejected with SQLSTATE 42501 while the seeded campaign remained submitted. A rollback-only database workflow then verified staff create/submit, manager approval denial, independent HOD approval, manager activation and completion; the QA campaign was rolled back and zero QA rows remained.

Hosted browser acceptance still requires a Vercel Preview deployment with READY status. A GitHub build passing does not establish hosted deployment.
