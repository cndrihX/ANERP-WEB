# ANERP Web Platform User Guide

This guide covers the online ANERP platform. It is separate from the customer's live ERP installed in the ANERP OVA.

## 1. Know which ANERP workspace you are using

| Workspace | Who uses it | What it is for |
|---|---|---|
| Public website | Prospective customers and visitors | Product information, access requests and contact routes. |
| Company portal | An authorised company contact | Company onboarding, subscription/licence requests, payments, receipts, notifications and support tickets. |
| Platform console | ANERP platform super-admins and delegated support staff | Central company onboarding, licences, plan administration, payment review, support and platform operations. |
| Evaluation dashboard | Approved demo users | A synthetic, time-limited and read-only preview of selected ERP screens and example data. |
| Customer ERP OVA | Customer employees and administrators | The actual company ERP, including GL, stock, procurement, sales/POS, HR and payroll records. This is managed in the separate ANERP OVA repository. |

The Web platform does not hold customer production ledgers, transactions, employee files or payroll. Never treat demo numbers or evaluation activity as the customer's live business data.

## 2. Prospective company onboarding

1. Review the public product and deployment information.
2. Submit the company access/onboarding request using accurate legal business and contact details.
3. Provide requested company identity, TIN and supporting document metadata through the approved secure channel.
4. Wait for an authorised platform review. Submission does not by itself create an active licence.
5. Once the company profile is approved, the authorised company contact can use the portal sign-in to manage subscription and support activity.

Do not submit passwords, bank-card data, MFA codes or unnecessary employee information in a public access request.

## 3. Company portal: subscription and licence

The portal is intended for authorised company contacts.

1. Sign in at `/portal/signin` using the company portal account.
2. Confirm the company and contact details shown for the account.
3. Open the subscription/licence area and request the appropriate company subscription term.
4. Follow the displayed payment instructions and provide the correct payment reference/evidence.
5. Check the payment state and receipt history. Payment is marked verified only after the authorised platform review or verified provider event.
6. After approval/verification, review the issued company entitlement and activation material. Keep activation material confidential and deliver it only to the authorised OVA operator.
7. Complete activation on the intended customer OVA. The OVA verifies its signed entitlement with the platform and keeps its operational ERP database locally.

A subscription covers the company and the registered operating locations within the licensed installation. Branch assignment remains an internal OVA access/data-scope control; it is not a separate branch subscription. A portal request, submitted transfer reference or uploaded proof is not itself payment verification or licence activation.

## 4. Payments and receipts

- Use the reference, currency and payment instructions displayed for the actual company order.
- Submit a payment only once for the intended order unless platform support instructs otherwise.
- Keep bank/provider evidence and the portal order/reference together.
- Check the portal for the reviewed status and official receipt.
- Contact support with the order/payment reference if a payment is pending, unmatched or rejected.

The portal does not allow users to mark their own payments as verified. Platform payment decisions remain an authorised server-side action.

## 5. Support tickets and notifications

1. Open the support area in the company portal.
2. Choose the relevant category and provide a specific subject, company/installation context and reproducible description.
3. Include error text, timestamps and non-sensitive evidence where useful.
4. Do not include passwords, private keys, activation secrets, card numbers, MFA codes or full personal identity records.
5. Monitor the ticket status and replies in the portal notification/ticket history.
6. Review recorded time and any displayed billable total before paying an approved chargeable support item.

Billable work should be selected only when the company agrees to the displayed hourly terms. Non-billable support remains separate from approved chargeable work.

## 6. Platform console roles

Platform console accounts are not customer OVA accounts.

- **Platform super-admin:** central company, licensing, subscription plan, payment, staff, platform settings, audit, support and evaluation administration.
- **Delegated platform support sub-admin:** only the support and other explicitly delegated operations granted by platform permissions.
- **Company portal user:** the company-scoped self-service experience. It does not have central platform administration powers.
- **Demo user:** read-only access to the approved synthetic company, subject to role permissions and access expiry.

Do not share a platform login with a customer OVA user. A company portal role does not automatically grant an OVA application role. A customer's role names and CRUD grants are maintained locally in the OVA Company Administration designer.

## 7. Read-only ERP evaluation

The evaluation dashboard is for product familiarisation. It is populated with synthetic sample data.

- Demo access must be approved and time-limited.
- The owner/admin, employee and viewer demo profiles expose different read-only areas.
- Each section and submodule checks its assigned view permissions server-side.
- Sensitive finance, payroll and employee details have additional role-based filtering.
- Create, update, delete, approval, posting, payment and delivery actions are not enabled in the hosted demo.
- Do not enter real customer, employee, payroll, tax or payment information into the evaluation environment.

The demo's navigation and role-aware entry checks are reconciled against the OVA's `CompanyModuleCatalog`. Every one of the 52 OVA submodules is represented in the read-only evaluation: ordinary OVA routes receive a matching synthetic view, while General Ledger Journals, Supplier Bills and Customer Invoices are clearly shown as panels inside the shared Finance workspace, just as they are in the OVA. The versioned reconciliation record is `lib/ova-demo-catalog.json`, sourced from [ANERP `CompanyModuleCatalog.php`](https://github.com/cndrihX/ANERP/blob/main/app/Support/CompanyModuleCatalog.php). The CI parity check is `npm run check:ova-parity`.

Where the central platform database intentionally does not store operational OVA tables, the corresponding view uses fixed synthetic examples with a clear read-only label. These are training fixtures, not live company transactions and not data synchronised from a customer's appliance. Monetary, payroll and employee-sensitive columns are filtered on the server using the evaluation role's permissions.

The demo includes Company, Inventory, Procurement, Finance, Sales, HR, Payroll, Reporting, Audit and Integrations. Approvals and Notifications are additional Web-only synthetic helper views; they are not separate OVA modules and cannot execute approvals, send messages or trigger production integrations. The OVA `CompanyModuleCatalog` and local role configuration remain authoritative for the actual on-premises ERP.

## 8. Canonical customer ERP hierarchy

The Web demo is aligned to the following OVA functional hierarchy. Its own read-only routes are illustrative and do not create or modify customer ERP records.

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
    │   ├── Customer / supplier credits, debit notes and refunds
    │   ├── Banking and reconciliation
    │   ├── Foreign exchange rates
    │   ├── GST summary, returns and withholding
    │   └── Section 65A withholding
    ├── Sales & Point of Sale
    │   ├── Sales orders and customer price lists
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
    ├── Audit & Investigations
    │   ├── Finance, HR and payroll
    │   ├── Sales and inventory
    │   ├── Procurement and users
    │   └── System/security and report access
    └── Integrations
        └── EFTPOS provider connections
```

Journals, supplier bills and customer invoices are finance work areas within the shared Finance workspace, not separate dashboard pages in the OVA. Audit remains read-only and department-scoped. The Web demo may expose additional overview/support pages, but these do not expand the live OVA product scope.

## 9. Security and account boundaries

- Use unique individual accounts and MFA where enabled.
- Give portal contacts only the company access they need.
- Do not use platform staff accounts for customer portal or OVA login.
- Do not copy production secrets or private customer data into demo/evaluation.
- Keep company documents and payment receipts in authenticated private storage.
- Report suspected account compromise, unexpected payment changes or licence issues through the authorised support path.
- Never treat a browser-hidden link as the security boundary; the server performs audience and permission checks.

## 10. Further documentation

- [Web Platform Architecture](WEB_PLATFORM.md) — product split, data boundaries and role-to-route rules.
- [Customer OVA User Guide](https://github.com/cndrihX/ANERP/blob/main/docs/ERP_USER_GUIDE.md) — how to use the actual ERP modules and workflows.
- [Customer OVA Release Acceptance Checklist](https://github.com/cndrihX/ANERP/blob/main/docs/RELEASE_ACCEPTANCE_CHECKLIST.md) — external acceptance evidence and release gates.
