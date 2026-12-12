# OVA governance integration contract

This document records the boundary between the on-premises ERP and the online ANERP Web Platform. It is a compatibility contract, not a claim that the synthetic Web evaluation workspace implements production ERP operations.

## Source of truth

- **Customer employee and operational data:** cndrihX/ANERP, customer-owned OVA PostgreSQL database.
- **Company roles and permissions:** OVA app/Support/CompanyPermissionMap.php, company membership and role records.
- **Company-specific table metadata:** OVA database, scoped by company and department.
- **Online identities, subscriptions, licences, payments, support and platform notifications:** this repository's central PostgreSQL database.
- **Evaluation:** synthetic kumul-trade-demo tenant only. Its action ledger is isolated from operational ledgers and the evaluation administrator remains read-only.

## OVA governance workflow contract

| Workflow | Authority and required behaviour |
|---|---|
| Employee records | HR HOD / HR Manager create and maintain employee records. HR Staff can upload employee attachments such as ID photos. Company login roles remain separate from HR job titles. |
| Employee table customisation | HR Manager submits custom-column requests; HR HOD approves before the active field definition changes. Custom employee values are metadata-backed. A populated custom column cannot be renamed, changed or deactivated until its values are cleared. |
| Department table customisation | The relevant department manager submits a request and that department's HOD approves it. Existing data-bearing department structures are protected from destructive CRUD. |
| Role customisation | Company System Administrator only. IT Manager and ordinary department managers must not create or change company roles. |
| Product pricing and SKU | Explicit Sales pricing / Merchandising permission is required to request a change. Sales or Merchandising HOD approval is required before the SKU, selling price or fee is changed. |
| Barcode controls | Barcode creation and removal are separate role permissions, available to authorised warehouse, purchasing and merchandising profiles. |
| Attachments | Private, company-scoped attachment storage; entity metadata includes original name, MIME type, size, hash and uploader. Download remains authenticated and permission-checked. |
| Bulk output | Selected, company-scoped employee and product records support CSV/Excel-compatible export, print/PDF via the workstation print dialog, and email via the company's configured SMTP transport. |
| Printers | Company System Administrator maintains network printer name, hostname, IP, gateway, DNS, subnet, port and protocol. Browser print routing remains subject to workstation/browser print security. |
| Concurrent sessions | Company System Administrator sets a per-user session ceiling. The OVA middleware tracks and revokes excess sessions. |
| Employee deletion | HR HOD requests; Company System Administrator approves. A full database backup is created first, approval responsibilities must be reassigned, and historical payroll/audit/ledger references are retained. |
| Notifications | OVA company SMTP settings are used. For linked employee accounts, the HR-maintained employee email field is the delivery destination, with the login email as fallback. |

## Web Platform compatibility rules

1. Do not copy customer employee, payroll, stock, supplier, invoice, printer or operational attachment data into this central database.
2. Do not turn the Web evaluation tenant into a writable hosted ERP. Demo actions remain synthetic and isolated in demo_action_records / demo_action_events.
3. Keep role descriptions and permission visibility aligned with the OVA role matrix, but do not expose production role-management or operational actions in the Web demo.
4. company_admin / owner / admin are the company-system-administration roles. it_manager may have delegated user/system operations but does not receive role-customisation authority.
5. Company-specific role and table definitions stay in the customer's OVA. They are not synchronised into the platform's licensing database.
6. Online email notifications belong to platform account, licensing, payment and support workflows. Employee HR notifications are delivered by the OVA through the company's own SMTP settings.

## Release compatibility checks

For a release touching either repository:

- Run OVA migrations and feature tests against PostgreSQL.
- Run OVA PHP syntax, container build and security workflows.
- Run Web TypeScript, production build and check:ova-parity.
- Confirm the Web demo remains read-only and tenant-isolated.
- Verify the OVA activation/licensing contract remains unchanged by operational governance migrations.
- Record external SMTP, printer, browser-print, real ESXi and customer UAT evidence separately; CI cannot certify those integrations.
