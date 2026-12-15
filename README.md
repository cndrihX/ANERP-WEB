# ANERP Web Platform

The ANERP Web Platform is the central online identity, company onboarding, subscription/licensing, payment-review, support and product-evaluation service for ANERP. It is a standalone Next.js application deployed on Vercel. It is **not** the production ERP and does not host customer operational ledgers or transactions.

- **Repository:** [cndrihX/ANERP-WEB](https://github.com/cndrihX/ANERP-WEB), branch `main`
- **Production hostname:** https://anerp-web.vercel.app
- **Stack:** Next.js 16, React 19, TypeScript, NextAuth, PostgreSQL, Tailwind CSS and Flowbite.
- **Related on-premises ERP/OVA:** [cndrihX/ANERP](https://github.com/cndrihX/ANERP)

> **Product boundary:** The customer's live ANERP ERP runs in a customer-owned VMware ESXi virtual machine delivered as an OVA. This website manages online accounts, company onboarding, subscriptions, licensing, payments and support. Its evaluation workspace uses a synthetic test tenant and a separate role-gated workflow ledger; it is not a hosted production ERP.

## 1. Architecture and data ownership

~~~mermaid
flowchart LR
 Browser[Customer, staff or prospect] --> Web[ANERP Web - Next.js/Vercel]
 Web --> Central[(Central platform PostgreSQL)]
 Central --> Online[Identity, onboarding metadata, licences, payments, support, notifications, evaluation and platform audit]
 Web -. "Signed activation and entitlement validation" .-> OVA[Customer OVA - Laravel]
 OVA --> Local[(Customer-local PostgreSQL)]
 Local --> ERP[GL, inventory, procurement, sales/POS, HR, payroll and operational records]
~~~

**Central platform data:** platform staff and client portal identities; company registration/contact and TIN/document-verification metadata; branches and operating-location metadata; company-wide subscription and licence state; payments, receipts and provider webhook state; support tickets, messages and time; notification preferences; evaluation approvals and synthetic demo membership; and platform audit records.

**Customer OVA data:** chart of accounts, general ledger, AP/AR, inventory/valuation ledgers, procurement, goods receipts, sales/POS, customers, suppliers, employees, attendance, leave, payroll, payslips, warehouse/bin movements and operational reports. These records remain in the customer's appliance.

The OVA calls the web platform for activation and signed entitlement validation. The entitlement identifies the company, subscription plan, operating-location coverage, installation/fingerprint and expiry. The issuer is the platform and the audience is `anerp-ova`. This integration does not make the central database the ERP operational database.

The cross-repository ownership and governance contract is documented in [OVA Governance Integration Contract](docs/OVA_GOVERNANCE_CONTRACT.md). Employee, table-customisation, pricing, printer, session, deletion and HR notification workflows remain OVA-local; the Web demo only reflects the read-only permission catalogue.

### Canonical customer OVA ERP hierarchy

The customer OVA's executable navigation source of truth is `app/Support/CompanyModuleCatalog.php` in [cndrihX/ANERP](https://github.com/cndrihX/ANERP). The Web evaluation mirrors its business grouping, but it does not own or change the OVA catalogue, production permissions or transactions.

```text
Customer ANERP OVA
└── Company workspace
    ├── Company Administration
    │   ├── Users & memberships
    │   ├── Roles & CRUD permissions
    │   ├── System & appliance settings
    │   └── Approval workflows
    ├── Inventory & Warehousing
    │   ├── Products & catalogue
    │   ├── Warehouses
    │   ├── Stock movements
    │   ├── Stock counts & adjustments
    │   ├── Replenishment
    │   ├── Warehouse bins & quarantine
    │   └── Transfer reconciliation
    ├── Procurement & Suppliers
    │   ├── Suppliers
    │   ├── Purchase orders
    │   ├── Supplier invoice matching
    │   ├── Import assessments
    │   └── Supplier stock returns
    ├── Finance & Accounting
    │   ├── Finance overview
    │   ├── General ledger journals
    │   ├── Supplier bills and customer invoices
    │   ├── Supplier payments and customer receipts
    │   ├── Customer statements and reminders
    │   ├── Credit, debit notes and refunds
    │   ├── Supplier credit notes
    │   ├── Banking and reconciliation
    │   ├── Foreign exchange rates
    │   ├── GST summary, returns and withholding certificates
    │   └── Section 65A withholding
    ├── Sales & Point of Sale
    │   ├── Sales orders
    │   ├── Customer price lists
    │   ├── Point of Sale
    │   ├── Customer sales returns
    │   └── Delivery runs
    ├── Human Resources
    │   ├── Employee records
    │   ├── Leave management
    │   └── Attendance
    ├── Payroll
    │   ├── Payroll runs
    │   └── Payslips
    ├── Reporting & Analytics
    │   └── Reports
    ├── Audit & Investigations (read-only, department-scoped)
    │   ├── Finance audit
    │   ├── HR audit
    │   ├── Payroll audit
    │   ├── Sales & POS audit
    │   ├── Inventory & warehouse audit
    │   ├── Procurement audit
    │   ├── Users & memberships audit
    │   ├── System & security audit
    │   └── Reporting & export audit
    └── Integrations
        └── EFTPOS provider connections
```

Some OVA Finance submodules (journals, supplier bills and customer invoices) are panels within the shared Finance workspace, not distinct dashboard routes; the demo sidebar identifies them as workspace panels and the Finance view contains their corresponding tables. The versioned parity manifest is `lib/ova-demo-catalog.json` and is checked by `npm run check:ova-parity` in CI. All 54 unique OVA module/submodule pairs must be represented by a role-authorised demo route or an explicitly labelled shared-workspace panel.

The central evaluation database does not replicate every OVA operational table. Missing transactional sources are represented with clearly labelled synthetic read-only fixtures, never as live or synchronised customer records. Approvals and Notifications are extra Web-only evaluation helpers, not OVA modules. Read access is checked against the OVA-aligned role profile. A separate demo_action_records / demo_action_events ledger lets evaluation staff exercise selected draft, submit, approve, reject and post stages; it never writes to customer-style invoice, payroll, stock, procurement, GST or bank ledgers.



## Licence administration

See [Licence administration and first-boot controls](docs/LICENCE_ADMIN_OPERATIONS.md) for issue/renew/correct/rollback rules and the remaining OVA rollout gates.

## 2. Audiences and role descriptions

| Role / audience | Entry route | Purpose and access boundary |
|---|---|---|
| Public visitor | Public pages | View product information, plans and capabilities; request onboarding or evaluation. |
| Platform super-admin (`super_admin`) | `/platform-login` | Central platform owner with full company, licensing, plans, payment, staff, settings, audit, support and evaluation administration. |
| Platform support sub-admin | `/platform-login` | Delegated staff account. Access is restricted by explicit platform permissions; it is not a super-admin session. |
| Company portal user | `/portal/signin` | Authenticated and company-scoped subscription, licence, payment, receipt, activation-key and support self-service. |
| Test Company Administrator (`evaluation_admin`) | `/demo/signin` | Broad test-company visibility and sensitive demo fields; permanently read-only. |
| Finance, Payroll, Sales, Procurement, HR and Inventory staff | `/demo/signin` | Each account receives its own OVA-aligned role and only the actions assigned to that role. |
| Cross-module test profiles | `/demo/signin` | Payroll–Finance and Sales–Finance liaison accounts can view selected Finance submodules without receiving broad Finance access. |
| Initial platform bootstrap invite | `/platform-bootstrap` | One-time, email-bound and expiring invitation for initial super-admin setup; not the regular login page. |

### OVA-aligned role and evaluation workflow hierarchy

The test workspace uses baseline role templates mirrored from the Laravel OVA's `CompanyPermissionMap`, plus two clearly named test-company cross-module profiles. It does not import a customer's customised OVA role records.

| Function / profile | Demo role codes |
|---|---|
| Evaluation company administrator (read-only) | `evaluation_admin` |
| Company administration (OVA baseline) | `company_admin`, `it_manager` |
| Finance and accounting | `finance_hod`, `finance_manager_gl`, `finance_manager_ap`, `finance_manager_ar`, `finance_manager`, `cost_controller`, `accountant` |
| Human resources and payroll | `hr_hod`, `payroll_hod`, `hr_payroll_hod`, `hr_manager`, `hr_staff`, `payroll_manager`, `payroll_staff`, `payroll_finance_liaison`, `employee`, `employee_self_service` |
| Procurement and purchasing | `procurement_hod`, `procurement_manager`, `procurement_approver`, `purchasing_staff` |
| Merchandising | `merchandising_hod`, `merchandising_manager`, `merchandising_staff` |
| Sales | `sales_rsm`, `sales_manager`, `sales_staff`, `sales_cashier`, `sales_approver`, `sales_finance_liaison` |
| Warehouse and inventory | `warehouse_hod`, `warehouse_manager`, `warehouse_staff`, `dispatch_staff`, `receiving_staff`, `inventory_manager` |
| General read-only | `viewer` |

Each profile carries the OVA permission codes for its functional duties. Examples: Finance HOD has finance posting and authorised FX/AP approval, while Finance Manager profiles are split across GL, AP and AR and do not inherit Finance HOD approval privileges. HR HOD can manage HR and approve leave; Payroll HOD can approve payroll; Payroll Manager can prepare payroll but not approve it; IT Manager has company user/role/security administration without automatically receiving Finance or Payroll approvals. Procurement, Sales and Warehouse approver roles remain separate from ordinary transaction-entry roles.

The demo checks each module/submodule's required view permissions before returning its page data. Sensitive data is also filtered by data area: finance values require Finance access, payroll values require Payroll access, and employee details require HR access. evaluation_admin is deliberately read-only. Other test-company roles can create and progress only the synthetic workflow records allowed by their assigned action permissions. Approval/posting remains restricted to HOD/approver profiles, and a user cannot approve or post their own record.

**Custom role boundary:** company-specific role names and permission assignments are configured in each customer's OVA database through its `/company/roles` designer. Those custom definitions are not synchronised to this central demo tenant. The two named liaison profiles are examples configured only for this test company; they do not change the OVA baseline roles or grant access to customer environments.

### Published evaluation accounts — Kumul Trade & Logistics

The `/demo/signin` page displays these login email addresses and the shared evaluation-only password. Use the same password for every account:

`ANERP-Eval-2026!`

| Role | Login email |
|---|---|
| Test Company Administrator (read-only) | `evaluation.admin@anerp.test` |
| Employee Self-Service (leave request) | `employee.selfservice@anerp.test` |
| Finance HOD | `finance.hod@anerp.test` |
| Finance Manager — General Ledger | `finance.manager.gl@anerp.test` |
| Finance Manager — Accounts Payable | `finance.manager.ap@anerp.test` |
| Accountant | `finance.accountant@anerp.test` |
| Payroll HOD | `payroll.hod@anerp.test` |
| Payroll Manager | `payroll.manager@anerp.test` |
| Payroll Staff | `payroll.staff@anerp.test` |
| Payroll & Finance Liaison | `payroll.finance@anerp.test` |
| Sales Regional Manager | `sales.rsm@anerp.test` |
| Sales Manager | `sales.manager@anerp.test` |
| Sales Staff | `sales.staff@anerp.test` |
| Sales & Finance Liaison | `sales.finance@anerp.test` |
| Procurement HOD | `procurement.hod@anerp.test` |
| Procurement Manager | `procurement.manager@anerp.test` |
| Purchasing Staff | `purchasing.staff@anerp.test` |
| HR HOD | `hr.hod@anerp.test` |
| HR Manager | `hr.manager@anerp.test` |
| HR Staff | `hr.staff@anerp.test` |
| Inventory Manager | `inventory.manager@anerp.test` |
| Warehouse Staff | `warehouse.staff@anerp.test` |

These are public synthetic credentials intended only for this evaluation tenant. They must never be used for real company accounts. The staff seed is `sql/seeds/2026_12_11_demo_evaluation_staff.sql`; the administrator seed is `sql/seeds/2026_12_11_demo_evaluation_admin.sql`. Together they create example employee records, logins and starter workflow items. Account access expires after 365 days and can be re-seeded for a reset.

**Cross-module examples:** Payroll & Finance Liaison can view Payroll plus Finance overview, payments, receipts and statements. Sales & Finance Liaison can view Sales plus Finance overview, customer invoices, receipts and statements. Neither profile receives the full `finance.view` permission; action rights remain independently checked.

### Evaluation workflow action model

The module pages include an evaluation workflow panel. Roles with the corresponding permissions can create a draft, submit it, and—where authorised—approve/reject or post it to the isolated demo ledger. The test company administrator cannot execute any action. Approval and posting actions are role-bound; the original creator cannot approve or post their own record.

The database-side function `anerp_demo_record_action` validates the active membership, fixed test-company slug, role/action permission, record ownership and valid state transition. The website runtime role has no direct insert/update/delete grant on the workflow tables; it can call only the scoped function and read the action ledger. None of these actions calls customer OVA APIs or changes operational demo tables such as `customer_invoices`, `supplier_bills`, `payroll_runs`, `inventory_balances` or `sales_orders`.

### Delegated platform permissions

Super-admins bypass the delegated permission checks. Sub-admin API calls are checked against these permission codes:

| Permission | Description |
|---|---|
| `companies.read`, `companies.manage` | Read and administer company onboarding records. |
| `licenses.read`, `licenses.manage` | Read, issue, update and administer OVA licences. |
| `plans.manage` | Maintain subscription plan terms and prices. |
| `payments.read`, `payments.review` | Inspect payments/receipts and review payment decisions. |
| `tickets.read`, `tickets.reply`, `tickets.assign`, `tickets.time` | Read, answer, assign and record support-service time. |
| `team.manage` | Manage delegated platform staff and permission grants. |
| `audit.read` | Access permitted platform audit records. |

A valid session for one audience must not grant access to another audience's workspace. Demo users are restricted to an active synthetic-company membership and are subject to access-expiry checks. The evaluation administrator is read-only; staff mutations are limited to the separate role-authorised test action ledger. The legacy `/signin` route is a compatibility redirect, not a shared sign-in form.

## 3. Browser page routes

These are the Next.js App Router pages implemented under `app/`. Dynamic segments are shown with braces; their source folders use square brackets.

| Route | Audience / guard | Purpose |
|---|---|---|
| `/` | Public | Product landing page and navigation. |
| `/about` | Public | Product and company information. |
| `/request-access` | Public prospect | Request company onboarding/access. |
| `/demo/request-access` | Public prospect | Request time-limited synthetic evaluation access. |
| `/demo/signin` | Approved demo account | Evaluation sign-in. |
| `/signin` | Compatibility redirect | Routes an existing platform, portal or demo session to its own workspace; otherwise enters the demo sign-in flow. |
| `/auth/redirect` | Auth callback | Resolve the audience-specific destination after authentication. |
| `/platform-login` | Platform staff | Platform super-admin/sub-admin sign-in. |
| `/platform-bootstrap` | One-time invitation holder | Complete initial platform super-admin setup using a valid invitation. |
| `/platform` | Super-admin | Platform overview; sub-admins are directed to the support workspace. |
| `/platform/companies` | Platform company permission | Central company onboarding and company records. |
| `/platform/evaluation` | Platform company-management permission | Evaluation request review and approval. |
| `/platform/licenses` | Platform licence permission | Company subscription and OVA licence administration. |
| `/platform/payments` | Platform payment permission | Payment review and receipt inspection. |
| `/platform/plans` | Platform plan permission | Subscription plan management. |
| `/platform/settings` | Super-admin only | Protected platform, domain/licensing endpoints, security, integration, email and OVA control settings. |

The Domain & endpoints settings use one canonical HTTPS origin to derive the licensing issuer, activation/validation URLs, client portal, platform API and Stripe/PayPal webhook destinations. Payment success/cancel redirects use this configured origin. Changing it also changes the `iss` claim on newly signed OVA entitlements, so the save requires explicit confirmation and records an audit event. Every installed OVA must update `ANERP_LICENSE_URL` to the same origin before its next central validation, and payment providers' webhook destinations must be updated in their provider dashboards; the RSA signing key and pinned public-key trust are not rotated by a domain change.
| `/platform/support` | Platform support permissions | Customer support desk. |
| `/platform/team` | Platform team-management permission | Delegated platform team administration. |
| `/portal/signin` | Company portal user | Client/company portal sign-in. |
| `/portal` | Authenticated portal user | Company-scoped subscription, licence, payment and support overview. |
| `/portal/request-license` | Authenticated portal user | Submit or renew the company-wide OVA licence request. |
| `/dashboard` | Approved demo user | Synthetic ERP overview; source fixtures are read-only. |
| `/dashboard/access` | Authenticated demo user | Explains role/module access restrictions. |
| `/dashboard/{section}` | Demo user with module access | Render a top-level role-authorised module overview. |
| `/dashboard/{section}/{submodule}` | Demo user with the submodule's view permission | Render one nested OVA-aligned synthetic submodule. The server checks its required permission before loading data. |
| `/robots.txt` | Public crawler | Generated crawler policy. |
| `/sitemap.xml` | Public crawler | Generated sitemap. |

### Demo module route keys

Only the following keys are accepted by `/dashboard/{section}`; unknown keys return not-found and disallowed keys redirect to the access page.

| Key | Browser route | Module shown |
|---|---|---|
| `company` | `/dashboard/company` | Company administration |
| `audit` | `/dashboard/audit` | Department audit investigations |
| `approvals` | `/dashboard/approvals` | Synthetic read-only approval inbox |
| `notifications` | `/dashboard/notifications` | Synthetic read-only notification inbox |
| `inventory` | `/dashboard/inventory` | Inventory and warehousing |
| `procurement` | `/dashboard/procurement` | Procurement and suppliers |
| `finance` | `/dashboard/finance` | Finance and accounting |
| `sales` | `/dashboard/sales` | Sales and point of sale |
| `hr` | `/dashboard/hr` | Human resources |
| `payroll` | `/dashboard/payroll` | Payroll |
| `reports` | `/dashboard/reports` | Reporting and analytics |
| `integrations` | `/dashboard/integrations` | Integrations |

### Synthetic ERP module and submodule hierarchy

The module names and functional grouping below mirror the OVA's `CompanyModuleCatalog`; the route column lists only nested pages actually exposed by the current Web demo. The module landing route is `/dashboard/{module}`; each leaf route is `/dashboard/{module}/{submodule}`. The nested pages load synthetic fixtures only after every required view permission is satisfied; role-authorised workflow controls write only to the separate evaluation action ledger. The OVA's shared Finance panels may be documented as separate submodules even where the demo has no separate leaf page.

| OVA module | Submodule | Web demo route | Sample data area |
|---|---|---|---|
| Company Administration | Users & memberships | `/dashboard/company/users` | Synthetic membership/role distribution |
| Company Administration | Roles & CRUD permissions | `/dashboard/company/roles` | Baseline OVA role/CRUD catalogue |
| Company Administration | Approval workflows | `/dashboard/company/approval-policies` | Synthetic approval policy defaults |
| Company Administration | System & appliance settings | `/dashboard/company/system-settings` | Sanitised appliance setting references |
| Company Administration | System operations (demo reference) | `/dashboard/company/system-operations` | Read-only operations guide |
| Company Administration | Company Admin audit (demo-only view) | `/dashboard/company/audit` | Synthetic administrative activity |
| Audit & Investigations | Finance audit | `/dashboard/audit/finance` | Synthetic finance events |
| Audit & Investigations | HR audit | `/dashboard/audit/hr` | Synthetic HR events |
| Audit & Investigations | Payroll audit | `/dashboard/audit/payroll` | Synthetic payroll events |
| Audit & Investigations | Sales & POS audit | `/dashboard/audit/sales` | Synthetic sales events |
| Audit & Investigations | Inventory & warehouse audit | `/dashboard/audit/inventory` | Synthetic inventory events |
| Audit & Investigations | Procurement audit | `/dashboard/audit/procurement` | Synthetic procurement events |
| Audit & Investigations | User & membership audit | `/dashboard/audit/users` | Synthetic access events |
| Audit & Investigations | System & security audit | `/dashboard/audit/system` | Synthetic system events |
| Audit & Investigations | Reporting & export audit | `/dashboard/audit/reports` | Synthetic reporting events |
| Inventory & Warehousing | Products & catalogue | `/dashboard/inventory/products` | Products, balances and movements |
| Inventory & Warehousing | Warehouses | `/dashboard/inventory/warehouses` | Warehouse/branch coverage |
| Inventory & Warehousing | Stock movements | `/dashboard/inventory/movements` | Movement history |
| Inventory & Warehousing | Stock counts & adjustments | `/dashboard/inventory/counts` | Count/adjustment status |
| Inventory & Warehousing | Replenishment | `/dashboard/inventory/replenishment` | Reorder and replenishment overview |
| Inventory & Warehousing | Warehouse bins & quarantine | `/dashboard/inventory/bins` | Bin/quarantine overview |
| Inventory & Warehousing | Transfer reconciliation | `/dashboard/inventory/transfers` | Transfer status |
| Procurement & Suppliers | Suppliers | `/dashboard/procurement/suppliers` | Synthetic supplier directory |
| Procurement & Suppliers | Purchase orders | `/dashboard/procurement/orders` | Purchase-order register |
| Procurement & Suppliers | Supplier invoice matching | `/dashboard/procurement/matching` | Invoice/order matching status |
| Procurement & Suppliers | Import assessments | `/dashboard/procurement/imports` | Import-assessment queue |
| Procurement & Suppliers | Supplier stock returns | `/dashboard/procurement/returns` | Supplier return status |
| Finance & Accounting | Finance overview | `/dashboard/finance/overview` | AR/AP synthetic summary |
| Finance & Accounting | Supplier payments | `/dashboard/finance/payments` | Supplier payment status |
| Finance & Accounting | Customer receipts | `/dashboard/finance/receipts` | Customer receipt summary |
| Finance & Accounting | Customer statements & reminders | `/dashboard/finance/statements` | Customer ledger references |
| Finance & Accounting | Credit, debit notes & refunds | `/dashboard/finance/credit-notes` | Customer adjustments |
| Finance & Accounting | Supplier credit notes | `/dashboard/finance/supplier-credit-notes` | Supplier adjustments |
| Finance & Accounting | Banking & reconciliation | `/dashboard/finance/banking` | Bank/EFTPOS reconciliation |
| Finance & Accounting | Foreign exchange rates | `/dashboard/finance/fx` | FX rate snapshots |
| Finance & Accounting | GST summary | `/dashboard/finance/gst-summary` | PNG GST summary |
| Finance & Accounting | GST returns | `/dashboard/finance/gst-returns` | GST return status |
| Finance & Accounting | GST withholding certificates | `/dashboard/finance/gst-withholding` | Withholding certificates |
| Finance & Accounting | Section 65A withholding | `/dashboard/finance/section-65a` | Notices/remittance summary |
| Sales & Point of Sale | Sales orders | `/dashboard/sales/orders` | Sales-order register |
| Sales & Point of Sale | Customer price lists | `/dashboard/sales/pricing` | Pricing structures |
| Sales & Point of Sale | Point of Sale | `/dashboard/sales/pos` | POS activity summary |
| Sales & Point of Sale | Customer sales returns | `/dashboard/sales/returns` | Return status |
| Sales & Point of Sale | Delivery runs | `/dashboard/sales/delivery` | Delivery execution |
| Human Resources | Employee records | `/dashboard/hr/people` | Synthetic employee directory |
| Human Resources | Leave management | `/dashboard/hr/leave` | Leave workflow summary |
| Human Resources | Attendance | `/dashboard/hr/attendance` | Attendance overview |
| Payroll | Payroll runs | `/dashboard/payroll/runs` | Payroll-period summaries |
| Payroll | Payslips | `/dashboard/payroll/payslips` | Payslip status summary |
| Reporting & Analytics | Reports | `/dashboard/reports/overview` | Synthetic reports |
| Integrations | EFTPOS provider connections | `/dashboard/integrations/eftpos` | Illustrative adapter metadata only |

The same page component is used for each leaf, but its route definition points to a specific data section. The company approval-policy, system-settings and role pages are read-only reference views. The synthetic Company Admin audit page is a demo convenience; the OVA's formal Audit & Investigations module is a separate department-scoped area.

The live OVA contains Finance submodules for general ledger journals, supplier bills and customer invoices, but those three are configured as `workspace: false` in the OVA catalogue and are presented within the shared Finance workspace rather than separate dashboard shortcuts. The demo's Finance overview is not a separate journal, supplier-bill or customer-invoice workflow. This Web demo cannot create, post, reverse, reconcile, approve, deliver or file a real OVA transaction. Its evaluation action panel only changes the isolated synthetic workflow ledger.

Approvals and Notifications are additional read-only demo navigation areas. They contain synthetic preview records and are not a second production approval or notification system. The Web demo uses shipped baseline profiles plus the explicitly labelled test-only cross-module and self-service profiles; customer-specific custom roles remain exclusively in the customer's OVA database.

| Demo-only utility | Submodule | Web demo route | Sample data area |
|---|---|---|---|
| Approvals | Approval inbox | `/dashboard/approvals/inbox` | Synthetic requests; no decisions or replay actions |
| Notifications | Notification inbox | `/dashboard/notifications/inbox` | Synthetic per-user notices; no messages are delivered |

## 4. HTTP API routes

The method list below reflects exported methods in the corresponding `app/api/**/route.ts` handler. Dynamic `{id}` parameters correspond to Next.js `[id]` folders.

| Endpoint | Methods | Audience / purpose |
|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | NextAuth sign-in, callback and session endpoints. |
| `/api/demo/access-request` | POST | Public demo-access request; Turnstile verification applies when enabled. |
| `/api/demo/actions` | GET / POST | Test-company-only workflow ledger; action permissions enforced by server and database. |
| `/api/health` | GET | Application/database health probe. |
| `/api/integrations/v1/installations` | GET | API-key-authenticated integration lookup for OVA installations. |
| `/api/licensing/activate` | POST | OVA activation request and signed entitlement issuance. |
| `/api/licensing/plans` | GET | Public subscription plan terms. |
| `/api/licensing/terms` | GET | Current legal terms required by the OVA activation flow. |
| `/api/licensing/validate` | POST | OVA entitlement validation/refresh bound to activation secret and installation fingerprint. |
| `/api/platform/bootstrap` | POST | Complete the one-time initial platform administrator bootstrap. |
| `/api/platform/companies` | GET, POST | List/create companies; delegated `companies.read`/`companies.manage`. |
| `/api/platform/evaluation-requests` | GET | List evaluation requests; `companies.read`. |
| `/api/platform/evaluation-requests/{id}` | PATCH | Review an evaluation request; `companies.manage`. |
| `/api/platform/license-requests` | GET | List company licence requests; `licenses.read`. |
| `/api/platform/license-requests/{id}` | PATCH | Review licence requests; `licenses.manage`. |
| `/api/platform/licenses` | GET, POST | List/create licences; `licenses.read`/`licenses.manage`. |
| `/api/platform/licenses/{id}` | PATCH | Administer a licence; `licenses.manage`. |
| `/api/platform/payments` | GET | List payments; `payments.read`. |
| `/api/platform/payments/{id}` | PATCH | Approve/review payment and fulfil company-wide licence; `payments.review`. |
| `/api/platform/payments/{id}/receipt` | GET | Retrieve an authorised receipt for review; `payments.read`. |
| `/api/platform/plans` | GET, PATCH | Read/update subscription plan definitions; plan updates require `plans.manage`. |
| `/api/platform/settings` | GET, PUT | Protected platform settings. |
| `/api/platform/settings/api-keys` | GET, POST | List/create platform integration API keys. |
| `/api/platform/settings/api-keys/{id}` | PATCH | Update/revoke an API key. |
| `/api/platform/settings/test-email` | POST | Send a platform email configuration test. |
| `/api/platform/support/agents` | GET | List support agents; `tickets.assign`. |
| `/api/platform/support/settings` | GET, PUT | Read/update support settings. |
| `/api/platform/team` | GET, POST | List/create delegated platform staff; `team.manage`. |
| `/api/platform/team/{id}` | PATCH | Update delegated platform staff; `team.manage`. |
| `/api/portal/checkout` | POST | Create a company-scoped payment checkout. |
| `/api/portal/checkout/paypal/capture` | POST | Capture and reconcile the authenticated company's PayPal checkout. |
| `/api/portal/license-requests` | POST | Submit a company-wide licence request. |
| `/api/portal/licenses` | GET | Read the authenticated company's licence state. |
| `/api/portal/licenses/{id}/key` | POST | Retrieve the authorised activation key for a company licence. |
| `/api/portal/overview` | GET | Company portal dashboard summary. |
| `/api/portal/payments` | GET | List company payments. |
| `/api/portal/payments/receipt` | POST | Submit a deposit/payment receipt for review. |
| `/api/public/overview` | GET | Public product overview data. |
| `/api/public/runtime-settings` | GET | Public-safe runtime settings; no server secrets. |
| `/api/security/turnstile/verify` | POST | Verify a Turnstile challenge and issue short-lived form proof. |
| `/api/support/tickets` | GET, POST | Read accessible support tickets or create a client ticket. |
| `/api/support/tickets/{id}` | PATCH | Assign/update a ticket; `tickets.assign`. |
| `/api/support/tickets/{id}/messages` | GET, POST | Read/reply to a ticket; portal ownership or platform ticket permissions required. |
| `/api/support/tickets/{id}/time` | POST | Record ticket service time; `tickets.time`. |
| `/api/traffic` | GET, POST | Ingest website traffic events and retrieve permitted traffic reporting. |
| `/api/webhooks/paypal` | POST | Verify/process PayPal provider webhook events. |
| `/api/webhooks/stripe` | POST | Verify/process Stripe signed webhook events. |

**Authorization conventions:** platform routes require a platform session and route-specific delegated permissions where applicable; portal routes use the authenticated company identity and must remain company-scoped; integration routes require a platform API key; provider webhooks must pass provider signature verification; licensing routes authenticate the OVA protocol and installation data rather than browser users. A payment redirect alone is not proof of a verified payment.

## 5. Component and service responsibilities

| Area | Main paths | Responsibility |
|---|---|---|
| Authentication | `auth.ts`, `app/api/auth/`, `lib/platform-auth.ts` | NextAuth providers, credentials validation, session claims and audience separation. |
| Public site | `app/page.tsx`, `app/about/`, `components/LiveOverview.tsx`, `components/CapabilityCarousel.tsx`, `components/LiveHeroPreview.tsx` | Public product information and capability previews. |
| Platform staff UI | `app/platform/`, `components/PlatformHome.tsx`, `components/PlatformShell.tsx` | Admin overview, navigation and platform screens. |
| Company onboarding | `app/api/platform/companies/`, `components/CompanyAdminPanel.tsx`, `components/PlatformBootstrapForm.tsx` | Company metadata, operating locations and initial staff bootstrap. |
| Licensing | `app/api/licensing/`, `app/api/platform/licenses/`, `lib/licensing.ts`, `lib/platform-crypto.ts` | Activation, validation, installation binding and RS256 entitlement generation. |
| Payments | `app/api/portal/checkout/`, `app/api/platform/payments/`, `app/api/webhooks/`, `lib/payments.ts` | Checkout, receipts, webhook validation, payment decisions and idempotent licence issuance/renewal. |
| Client portal | `app/portal/`, `components/PortalDashboard.tsx`, `components/PortalLicenseRequest.tsx` | Company-scoped subscription and support self-service. |
| Evaluation | `app/demo/`, `app/dashboard/`, `app/api/demo/actions/`, `lib/access-control.ts`, `lib/dashboard-data.ts` | OVA-aligned hierarchy; baseline plus named test-only cross-module roles; synthetic fixtures and isolated role-action workflow ledger. |
| Support | `app/api/support/`, `components/SupportAdminPanel.tsx` | Ticket lifecycle, messages, assignment and time records. |
| Platform configuration | `app/platform/settings/`, `components/PlatformSettingsPanel.tsx`, `lib/platform-settings.ts` | Protected runtime, security, integrations, communications and OVA control policy. |
| Analytics | `app/api/traffic/`, `components/TrafficOverview.tsx`, `components/VisitorTracker.tsx` | Public traffic ingestion and reporting. |
| Data access | `lib/db.ts`, `sql/migrations/` | Central PostgreSQL connection and schema evolution. |
| Shared visual layer | `components/`, `app/globals.css`, `public/` | Reusable UI, styles, brand and preview assets. |

## 6. Configuration and development

Use `.env.example` as the variable-name template. Configure real production values using Vercel's encrypted environment settings. Never commit `.env.local`, credentials, bootstrap tokens, API keys, private signing keys, database URLs or customer data.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Central platform PostgreSQL connection. |
| `AUTH_SECRET` | NextAuth session/JWT signing. |
| `AUTH_TRUST_HOST` | Reverse-proxy host trust. |
| `DEMO_COMPANY_SLUG` | Synthetic demo company selector. |
| `DEMO_ADMIN_EMAIL` / `DEMO_PASSWORD_HASH` | Demo owner identity and password hash. |
| `DEMO_EMPLOYEE_EMAIL` / `DEMO_EMPLOYEE_PASSWORD_HASH` | Demo employee identity and password hash. |
| `ANERP_LICENSE_ENCRYPTION_KEY` | Encrypts activation material. |
| `ANERP_LICENSE_PRIVATE_KEY` | RS256 signing key; server only. |
| `ANERP_LICENSE_HASH_SECRET` | Server-side keyed hashing. |
| `ANERP_RECEIPT_ENCRYPTION_KEY` | Payment receipt encryption. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional Google OAuth. |
| `AUTH_LINKEDIN_ID` / `AUTH_LINKEDIN_SECRET` | Optional LinkedIn OAuth. |

Requirements: Node.js 22+, npm and PostgreSQL with the platform schema applied.

~~~bash
cp .env.example .env.local
# Configure DATABASE_URL and AUTH_SECRET in .env.local.
npm install
npm run dev
npm run typecheck
npm run build
npm start
~~~

The scripts in `package.json` are `dev` (development server), `build` (production build), `start` (production server) and `typecheck` (TypeScript validation). CI workflow definitions are in `.github/workflows/`.

## 7. Repository structure and file responsibility guide

The structure tree below is generated from the recursive Git tree of the inspected `main` revision. It lists every tracked file and directory in that revision, including nested app/API routes, UI components, libraries, SQL migrations, assets, documentation, types and workflow configuration. It is an inventory of tracked source, not a runtime call graph.

| Path | Responsibility |
|---|---|
| `.github/workflows/` | Automated web platform validation/build workflow. |
| `app/` | Browser pages, API handlers, metadata and global styles. |
| `app/api/` | Server endpoints for identity, licensing, platform, portal, support, security, traffic and webhooks. |
| `app/platform/` | Platform staff workspace and page-level role guards. |
| `app/portal/` | Client/company portal. |
| `app/dashboard/` | Synthetic demo workspace, top-level module overviews, nested submodule pages, role/access summary and isolated staff workflow panels. |
| `components/` | Domain panels, form controls, navigation shells, cards and loading states. |
| `lib/` | Authentication, authorization, baseline OVA role profiles, nested demo module/submodule catalogue, database, licensing, payment and demo-data services. |
| `sql/migrations/` | Central platform schema migrations. |
| `public/` | Brand assets and product preview artwork. |
| `docs/` | Architecture and product-boundary notes. |
| `types/` | NextAuth user/session type augmentation. |

### Complete tracked tree

- Repository: `cndrihX/ANERP-WEB`
- Branch: `main`
- Commit inspected: `4596b3073bb14492594a7264b8639ef251351278`
- Inventory: 149 tracked files; 99 directory entries.

~~~text
├── .env.example
├── .github/
│   └── workflows/
│       └── web-platform.yml
├── .gitignore
├── app/
│   ├── about/
│   │   └── page.tsx
│   ├── api/
│   │   ├── auth/
│   │   │   └── [...nextauth]/
│   │   │       └── route.ts
│   │   ├── demo/
│   │   │   └── access-request/
│   │   │       └── route.ts
│   │   ├── health/
│   │   │   └── route.ts
│   │   ├── integrations/
│   │   │   └── v1/
│   │   │       └── installations/
│   │   │           └── route.ts
│   │   ├── licensing/
│   │   │   ├── activate/
│   │   │   │   └── route.ts
│   │   │   ├── plans/
│   │   │   │   └── route.ts
│   │   │   ├── terms/
│   │   │   │   └── route.ts
│   │   │   └── validate/
│   │   │       └── route.ts
│   │   ├── platform/
│   │   │   ├── bootstrap/
│   │   │   │   └── route.ts
│   │   │   ├── companies/
│   │   │   │   └── route.ts
│   │   │   ├── evaluation-requests/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── license-requests/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── licenses/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── payments/
│   │   │   │   ├── [id]/
│   │   │   │   │   ├── receipt/
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── plans/
│   │   │   │   └── route.ts
│   │   │   ├── settings/
│   │   │   │   ├── api-keys/
│   │   │   │   │   ├── [id]/
│   │   │   │   │   │   └── route.ts
│   │   │   │   │   └── route.ts
│   │   │   │   ├── route.ts
│   │   │   │   └── test-email/
│   │   │   │       └── route.ts
│   │   │   ├── support/
│   │   │   │   ├── agents/
│   │   │   │   │   └── route.ts
│   │   │   │   └── settings/
│   │   │   │       └── route.ts
│   │   │   └── team/
│   │   │       ├── [id]/
│   │   │       │   └── route.ts
│   │   │       └── route.ts
│   │   ├── portal/
│   │   │   ├── checkout/
│   │   │   │   ├── paypal/
│   │   │   │   │   └── capture/
│   │   │   │   │       └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── license-requests/
│   │   │   │   └── route.ts
│   │   │   ├── licenses/
│   │   │   │   ├── [id]/
│   │   │   │   │   └── key/
│   │   │   │   │       └── route.ts
│   │   │   │   └── route.ts
│   │   │   ├── overview/
│   │   │   │   └── route.ts
│   │   │   └── payments/
│   │   │       ├── receipt/
│   │   │       │   └── route.ts
│   │   │       └── route.ts
│   │   ├── public/
│   │   │   ├── overview/
│   │   │   │   └── route.ts
│   │   │   └── runtime-settings/
│   │   │       └── route.ts
│   │   ├── security/
│   │   │   └── turnstile/
│   │   │       └── verify/
│   │   │           └── route.ts
│   │   ├── support/
│   │   │   └── tickets/
│   │   │       ├── [id]/
│   │   │       │   ├── messages/
│   │   │       │   │   └── route.ts
│   │   │       │   ├── route.ts
│   │   │       │   └── time/
│   │   │       │       └── route.ts
│   │   │       └── route.ts
│   │   ├── traffic/
│   │   │   └── route.ts
│   │   └── webhooks/
│   │       ├── paypal/
│   │       │   └── route.ts
│   │       └── stripe/
│   │           └── route.ts
│   ├── auth/
│   │   └── redirect/
│   │       └── page.tsx
│   ├── dashboard/
│   │   ├── [section]/
│   │   │   ├── [submodule]/
│   │   │   │   └── page.tsx
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── access/
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── layout.tsx
│   │   ├── loading.tsx
│   │   └── page.tsx
│   ├── demo/
│   │   ├── request-access/
│   │   │   └── page.tsx
│   │   └── signin/
│   │       └── page.tsx
│   ├── globals.css
│   ├── icon.svg
│   ├── layout.tsx
│   ├── page.tsx
│   ├── platform/
│   │   ├── companies/
│   │   │   └── page.tsx
│   │   ├── evaluation/
│   │   │   └── page.tsx
│   │   ├── layout.tsx
│   │   ├── licenses/
│   │   │   └── page.tsx
│   │   ├── page.tsx
│   │   ├── payments/
│   │   │   └── page.tsx
│   │   ├── plans/
│   │   │   └── page.tsx
│   │   ├── settings/
│   │   │   └── page.tsx
│   │   ├── support/
│   │   │   └── page.tsx
│   │   └── team/
│   │       └── page.tsx
│   ├── platform-bootstrap/
│   │   └── page.tsx
│   ├── platform-login/
│   │   └── page.tsx
│   ├── portal/
│   │   ├── page.tsx
│   │   ├── request-license/
│   │   │   └── page.tsx
│   │   └── signin/
│   │       └── page.tsx
│   ├── request-access/
│   │   └── page.tsx
│   ├── robots.ts
│   ├── signin/
│   │   └── page.tsx
│   └── sitemap.ts
├── auth.ts
├── components/
│   ├── CapabilityCarousel.tsx
│   ├── CompanyAdminPanel.tsx
│   ├── DashboardCharts.tsx
│   ├── DashboardLoading.tsx
│   ├── DashboardShell.tsx
│   ├── DemoAccessRequestForm.tsx
│   ├── DemoModuleView.tsx
│   ├── DeveloperBanner.tsx
│   ├── EvaluationAccessPanel.tsx
│   ├── LicenseAdminPanel.tsx
│   ├── LicensePlans.tsx
│   ├── LiveHeroPreview.tsx
│   ├── LiveOverview.tsx
│   ├── PaymentReviewPanel.tsx
│   ├── PlanAdminPanel.tsx
│   ├── PlatformBootstrapForm.tsx
│   ├── PlatformHome.tsx
│   ├── PlatformSettingsPanel.tsx
│   ├── PlatformShell.tsx
│   ├── PlatformTeamPanel.tsx
│   ├── PortalDashboard.tsx
│   ├── PortalLicenseRequest.tsx
│   ├── RuntimeSiteBanner.tsx
│   ├── SignInForm.tsx
│   ├── SignInPageShell.tsx
│   ├── SupportAdminPanel.tsx
│   ├── TrafficOverview.tsx
│   ├── TurnstileWidget.tsx
│   └── VisitorTracker.tsx
├── docs/
│   ├── PRODUCT_DEPLOYMENT_BOUNDARIES.md
│   └── WEB_PLATFORM.md
├── lib/
│   ├── access-control.ts
│   ├── dashboard-data.ts
│   ├── db.ts
│   ├── format.ts
│   ├── licensing.ts
│   ├── ova-control-policy.ts
│   ├── password.ts
│   ├── payments.ts
│   ├── platform-api-keys.ts
│   ├── platform-auth.ts
│   ├── platform-crypto.ts
│   ├── platform-mail.ts
│   ├── platform-settings.ts
│   └── turnstile.ts
├── LICENSE
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── public/
│   ├── anerplogo.svg
│   └── platform-previews/
│       ├── finance-light.svg
│       ├── inventory-light.svg
│       ├── people-light.svg
│       ├── procurement-light.svg
│       └── sales-light.svg
├── README.md
├── sql/
│   └── migrations/
│       ├── 2026_12_09_000000_platform_schema_baseline.sql
│       ├── 2026_12_09_000001_create_website_traffic_events.sql
│       ├── 2026_12_09_000002_platform_initial_admin_bootstrap.sql
│       ├── 2026_12_09_000003_company_wide_licensing.sql
│       └── 2026_12_09_000004_company_license_requests_and_unscoped_licensing.sql
├── tailwind.config.ts
├── tsconfig.json
└── types/
    └── next-auth.d.ts
~~~

## 8. Security and release verification

- Preserve separation between central platform data and customer-local operational ERP data.
- Enforce company scoping on every portal read and mutation; never trust a browser-supplied company identifier.
- Keep delegated platform permissions least-privilege. Support roles must not implicitly become super-admin.
- Operational evaluation fixtures must remain synthetic and read-only. Any writable evaluation action must stay in `demo_action_records` / `demo_action_events`, be company/role-scoped, and never mutate operational ERP tables. Demo memberships remain expiry-controlled.
- Store receipts and company documents in private, authenticated storage.
- Verify provider signatures before changing payment state; make payment fulfilment idempotent and auditable.
- Keep private signing/encryption keys and server credentials out of the OVA and browser bundles. Only the matching public entitlement-verification key belongs in the OVA.
- Validate activation/refresh token signatures on the OVA and test the full round-trip before a release.
- A successful TypeScript check/build does not certify role isolation, live payment-provider readiness, notification delivery or a real ESXi/OVA activation. Test each audience, protected permission boundary, webhook signature path and OVA verification before release.

For appliance setup and recovery, consult [ESXi deployment](https://github.com/cndrihX/ANERP/blob/main/docs/ESXI_DEPLOYMENT.md) and [backup/restore](https://github.com/cndrihX/ANERP/blob/main/docs/OPERATIONS_BACKUP_RESTORE.md).

## Staff onboarding and role-to-route access

The evaluation dashboard shows the module/submodule visibility and selected workflow actions produced by the demo session's assigned role. It is not the staff administration system and cannot change real company access. The synthetic employee directory and evaluation memberships are seeded examples.

In the live customer OVA, Company Administration is the source of truth for staff login access:

1. A Company Owner or delegated Company Administrator invites a staff member and selects the required system access role before the invitation is sent.
2. On acceptance, the company membership is created with that selected role. Registered permissions determine both navigation visibility and server-side route access. HR Staff, HR Manager, HR HOD, Payroll Manager and Payroll HOD therefore receive different route sets according to their role grants.
3. HR creates the employment record and links it to the active company login. The employee record displays the current membership role; linking the record does not grant or change permissions.
4. Department and job-title values are descriptive HR data, not authorization inputs. An employee record without a linked active login cannot sign in or open ERP modules.

The Web demo uses the isolated synthetic Kumul Trade & Logistics test tenant. The Test Company Administrator is read-only; staff roles can use only the separately stored test workflow actions granted to them. Payroll–Finance and Sales–Finance are explicit test-only custom profiles that demonstrate narrow cross-module visibility. Customer-specific role names and permission changes remain local to each OVA and are not synchronised to this web test environment.

For company contacts and staff, see the [Web Platform User Guide](docs/WEB_USER_GUIDE.md). For actual ERP work, follow the OVA's [ERP User Guide](https://github.com/cndrihX/ANERP/blob/main/docs/ERP_USER_GUIDE.md).

## Current delivery ledger (checked 15 December 2026, PNG time)

Read this README before every WEB work session. Update this ledger whenever implementation or verification changes. A committed route is not a deployed route; a committed SQL file is not an applied migration; a static parity check is not a live tenant-isolation test.

### Completed in source
- [x] Existing role-gated synthetic scanner catalogue and browser-session test API.
- [x] Mobile evaluation login route and six-hour HMAC-signed bearer token.
- [x] Mobile GET catalogue/session and POST start/scan/close routes.
- [x] Each mobile bearer request rechecks user, active demo-company membership, expiry and current inventory.barcode.manage permission.
- [x] Mobile scan idempotency-key column and partial unique index migration.
- [x] Mobile scanner source contract included in OVA/Web parity checker.
- [x] Evaluation scanner API writes only to synthetic demo scanner tables, not OVA operational ledgers.

### Outstanding — source and automated verification
- [ ] Add route-level automated tests for login success/failure, denied role, disabled scanner, malformed/expired token, membership revocation, tenant mismatch, session ownership, closed session, scan validation and duplicate/racing idempotency requests.
- [ ] Review and test mobile auth rate limiting and abuse controls; do not rely solely on a six-hour token expiry.
- [ ] Verify SQL migration compatibility against the live schema and existing data, including grants and uniqueness behavior.
- [ ] Run npm typecheck, parity checks, buyer-portal regression checks and production build; fix any actual diagnostics.
- [ ] Resolve CI workflow execution failures and record a successful run with executed steps.

### Outstanding — database and deployment
- [ ] Apply migrations 2026_12_12_000008_demo_scanner_test_environment.sql and 2026_12_12_000009_demo_scanner_mobile_auth.sql in order to the intended evaluation PostgreSQL database.
- [ ] Verify seeded Kumul Trade demo scanner settings and catalogue rows after migration.
- [ ] Verify Vercel production deployment includes both mobile route handlers and uses the correct AUTH_SECRET (at least 32 characters) plus least-privilege database grants.
- [ ] Run deployed API acceptance: login, role denial, start, known/unknown barcode, repeated idempotency key, close, expiry, membership removal and cross-tenant access denial.
- [ ] Perform database-level proof that evaluation scanner writes cannot touch customer OVA or central production ledgers.
- [ ] Confirm the correct production hostname and deployment promotion; do not infer production readiness from a preview URL or source commit.

### Outstanding — product and cross-repository acceptance
- [ ] Keep department-specific evaluation accounts and CRUD/action grants aligned with OVA role policy; preserve the read-only evaluation_admin and separately scoped cross-module liaison profiles.
- [ ] Complete Android evaluation acceptance after a verified APK exists.
- [ ] Keep purchased-company OVA device authentication/enrolment separate from synthetic WEB demo authentication.
- [ ] Document and test any OVA/Web catalogue or permission parity changes before release.

### Verification record
- Latest WEB main-branch workflow run checked: `49417988952` — **success** for commit `a2d4ac6435c458e0b02acffe02225bb521b28cba`. The workflow checked out the exact OVA catalogue commit, installed dependencies, passed the OVA parity check and TypeScript typecheck, and completed the production build.
- The WEB OVA demo manifest now pins the OVA main commit `9051356b61ce328effaefde5622614fc6bca2908`. The canonical `CompanyModuleCatalog.php` blob is unchanged from the previously pinned source, and the exact-commit OVA parity workflow passed.
- Latest Vercel Production deployment checked: `dpl_3s2ouxiWcTCW3TU2C383kUR9R87X`, commit `a2d4ac6435c458e0b02acffe02225bb521b28cba`, state **READY**; aliases include `anerp-web.vercel.app` and the main-branch Vercel hostname.
- The Production domain, public route smoke checks, platform/portal access contracts and canonical domain configuration are documented in `docs/RELEASE_PARITY_AUDIT_2026-12-15.md`.
- Mobile login/scanner routes and migrations are committed; live mobile API acceptance and database-level tenant-isolation proof remain outstanding. A green general build is not a substitute for those runtime tests.

## Retail, POS and barcode-scanner evaluation

The isolated evaluation tenant includes separate Retail and Point of Sale profiles: Retail HOD, Retail Manager, Assistant Manager, Supervisor, Retail Staff, Merchandising Staff, Stock Controller and Returns Officer; POS Manager, Supervisor, Senior Cashier, Cashier and read-only POS Auditor. The test account list contains one entry per email address (no duplicate Retail/POS entries). All evaluation users use the password displayed on the sign-in page.

Apply `sql/seeds/2026_12_12_demo_retail_pos_staff.sql` to provision the synthetic staff and memberships. Apply `sql/migrations/2026_12_12_000008_demo_scanner_test_environment.sql` to create the separate scanner test catalogue, settings and scan-session ledger.

### Scanner test API

The scanner API is restricted to the demo tenant and requires a signed-in evaluation account with `inventory.barcode.manage`:
- `GET /api/demo/scanner-test` lists the synthetic test catalogue and recent scan sessions.
- `POST /api/demo/scanner-test` with `{"action":"start"}` creates a scan session.
- `POST /api/demo/scanner-test` with `{"action":"scan","sessionId":1,"barcode":"9300000000001","quantity":1}` records a scan.
- `POST /api/demo/scanner-test` with `{"action":"close","sessionId":1}` closes the session.

The browser API above uses the normal ANERP-WEB session. A separate mobile-only bearer API has now been added for the Android evaluation build:
- Apply sql/migrations/2026_12_12_000009_demo_scanner_mobile_auth.sql after migration 000008.
- POST /api/mobile/v1/demo/scanner/login accepts a synthetic evaluation staff email/password and issues a six-hour signed bearer token. The role must have inventory.barcode.manage. The AUTH_SECRET environment variable must be configured.
- GET /api/mobile/v1/demo/scanner returns the synthetic test catalogue and session list.
- POST /api/mobile/v1/demo/scanner accepts start, scan and close actions. Scan requests require an idempotencyKey; repeated keys for the same company and actor return the existing scan instead of recording it twice.
- Every bearer request rechecks active user, active membership, evaluation-company scope, membership expiry and current barcode permission. The token is not valid for OVA endpoints.
- This API writes only to the evaluation scanner session and scan tables. It never writes customer OVA inventory or stock ledgers.

Source implementation is committed. The SQL migration still needs to be applied to the intended evaluation database, and the Vercel deployment plus live API contract tests must be verified before marking the mobile evaluation service operational. The production Android scanner integration still requires OVA-local device enrolment, revocable company/branch/warehouse-scoped credentials, encrypted offline synchronization and stocktake approval integration. No live stock quantities or inventory ledger rows are changed by the WEB demo API.



## Mobile scanner delivery and verification update — 12 December 2026

- The three evaluation scanner migrations are present on the Neon `anerp-demo` production branch: `2026_12_12_000008_demo_scanner_test_environment.sql`, `000009_demo_scanner_mobile_auth.sql` and `000010_demo_mobile_scanner_login_throttle.sql`.
- Production schema read-back returned one `demo_scanner_settings` row, eight synthetic scanner catalogue items, the mobile login-throttle table and the scan `idempotency_key` column. No scanner sessions or scans had been written at read-back time. The scanner catalogue rows belong to one company; empty session/scan tables have no cross-tenant rows to compare yet.
- Latest inspected production deployment is READY at commit `96d2c15a3f152e374e96376c8e2d680658b9512e` (demo sign-in account table now separates Role / position, Access scope and Login email). The production alias is served by Vercel; live authenticated API acceptance is still required.
- A production/preview `AUTH_SECRET` environment-variable entry exists. The Vercel connector returned metadata but not its decrypted value, so the actual secret length and signing/verification behavior remain unverified.
- Login, authenticated start/scan/duplicate/close/expiry, membership-revocation and tenant-isolation API tests have not yet been completed against production. The static contract checker is not a substitute for route-level integration tests.
- The latest WEB GitHub workflow for commit `96d2c15` failed before any job steps ran (empty step list); no TypeScript or build diagnostic was produced. The deployment's READY state is independent of that Actions result.

## Release readiness

The current cross-repository parity, Vercel Production deployment and licensing findings are recorded in [the 2026-12-15 release parity audit](docs/RELEASE_PARITY_AUDIT_2026-12-15.md). The latest main-branch Production deployment is READY and public route smoke checks pass. Firecrawl browser acceptance has successfully signed in the read-only evaluation administrator and exercised the OVA-aligned dashboard route set. Authenticated Super Admin/customer-portal workflows, the OVA-side licensing default migration, real OVA activation/validation, and obsolete feature-preview alias cleanup remain gated on the verification items in that report.


## Commercial blueprints, licensing and isolated sandbox integration

The online portal can read the PNG industry blueprint catalogue and request validation of an edited organization graph through the customer's ANERP OVA API. Configure the server-only `ANERP_API_BASE_URL` to the public HTTPS origin of that OVA API and `ANERP_SANDBOX_API_URL` to the OVA's isolated preview-session API. These are WEB-to-OVA settings; do not set either to the WEB production hostname.

The licence issuer flows in the opposite direction. Each installed OVA uses its own `ANERP_LICENSE_URL` setting to call the canonical ANERP-WEB licensing service. WEB Super Admin → System settings → Domain & endpoints stores one canonical public HTTPS origin and derives the activation, validation, portal, platform API and payment-webhook URLs. A domain change requires explicit confirmation, an audit entry, verified DNS/TLS on the new domain, updated provider webhook destinations and the same new `ANERP_LICENSE_URL` on every installed OVA before its next validation. The OVA repository provides a protected Oracle sync workflow with an explicit HTTPS-origin input for this migration.

Blueprint validation and sandbox provisioning fail closed when the configured OVA API is unreachable. Synthetic WEB evaluation data remains isolated from customer OVA ledgers. Do not expose OVA API endpoints, HMAC provisioning secrets, RSA private keys or payment credentials through `NEXT_PUBLIC_*` variables.

The current production WEB hostname is `https://anerp-web.vercel.app`. A new domain must be verified on the hosting provider before saving it as the platform origin. The OVA API and TLS ingress are separate deployment prerequisites: until the Oracle application is publicly reachable over HTTPS and the corresponding Vercel server-only API origins are configured, blueprint-backed proposals and live sandbox provisioning remain staging-only.
