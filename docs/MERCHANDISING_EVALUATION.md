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
Apply `sql/migrations/2026_12_11_000006_demo_merchandising_workflows.sql`, then `sql/migrations/2026_12_11_000007_require_merchandising_approval_dual_grants.sql`, before `sql/seeds/2026_12_11_demo_merchandising_staff.sql` on the isolated anerp-demo project, production branch production. The follow-up migration hardens the database function so approval/rejection requires both the Merchandising approval permission and the protected department approval grant. The migration grants execution of the narrowly scoped SECURITY DEFINER function to anerp_web_readonly; it does not grant that role direct table writes. The seed is idempotent and adds three demo memberships, employee records and one submitted sample campaign.

## Acceptance evidence
The migration and seed have been applied to the isolated anerp-demo production branch. Verified three active staff memberships, employee records, the submitted starter campaign, the read-only function grant and evaluation-admin write denial. The full create → submit → HOD approve → manager activate → complete lifecycle, plus staff/manager approval denial and creator self-approval denial, passed on a temporary Neon branch before rollout. The role-based SQL workflow was exercised through the read-only application role: staff created/submitted, a different HOD approved, a manager activated, self-approval was rejected, and the evaluation administrator was denied writes. The temporary branch was deleted after the test.

Hosted browser acceptance still requires a Vercel Preview deployment with READY status. A GitHub build passing does not establish hosted deployment.
