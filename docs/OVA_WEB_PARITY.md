# ANERP Web / OVA parity boundary

## Purpose

The hosted ANERP Web application includes a **read-only evaluation workspace** for demonstrating the on-premises OVA navigation, baseline role visibility and the shape of selected Company Admin, Audit and approval workflows.

It is not a remote console for a customer OVA. It does not connect to a customer appliance database, host network, SMTP server, SMS gateway, file archive, or PostgreSQL scheduler.

## Read-only evaluation surfaces

- **Company Administration:** synthetic user/membership summaries, the scoped Company Admin and IT Manager baseline roles, baseline rights, a representative Read/Create/Update/Delete matrix, approval-policy defaults, OVA system settings and a system-operations reference for backup, restore, repair, cache, ping/DNS, scheduler, logs, licensing, host configuration and offboarding.
- **Company Admin audit:** synthetic company-wide administrative activity. This is deliberately separate from the department-scoped Audit module.
- **Department Audit:** separate Finance, HR, Payroll, Sales, Inventory, Procurement, User Access, System and Report investigations. Demo navigation is controlled by the baseline Audit HOD, Audit Manager and Audit Staff scope grants.
- **Approvals:** synthetic inbox rows for demonstration. No approval, rejection, cancellation, replay or reversal action is available in the Web demo.
- **Notifications:** synthetic per-user inbox rows with no email or SMS messages sent by the Web demo.
- **ERP workspaces:** sample read-only views of the hosted demo tenant. No OVA transactional writes or customer data are exposed.

## What must be tested against the OVA

These behaviors require the Laravel/PostgreSQL appliance runtime and cannot be certified by the Web demo:

- Every submodule's independent CRUD Read/Create/Update/Delete checks, including route-level authorization and branch scope.
- Approval staging, encrypted attachment replay, approver policy changes, self-approval prevention, MFA evidence, native workflow handoff, and failure/compensation behavior.
- Audit capture of actual reads and mutations, before/after snapshots, role-at-time metadata, redaction, immutability and cross-tenant isolation.
- Actual in-app notifications, SMTP and SMS gateway acceptance, provider message logs and device/mailbox delivery. The OVA source includes per-channel accepted/failed/skipped attempt records, bounded retry/backoff handling and provider delivery callback reconciliation. These code paths still require live SMTP/SMS credentials, provider-specific callback configuration and delivery acceptance tests; none run from this Web demo.
- PostgreSQL backup creation, archive verification, restore, safety snapshot, repair, retention and the 00:00/00:20 scheduler execution.
- Hostname, static IP, DNS, gateway, timezone and NTP application/rollback on an isolated VM.
- Employee offboarding archive completeness, integrity verification, retention and recovery procedure.
- OVA login provisioning, password recovery through the selected company's SMTP profile, and multiple-company membership edge cases.

The Web branch is therefore a UI and permission-visibility test layer. A passing Web build does not establish that the OVA backend, Docker image, or ESXi appliance is release-ready.


## OVA implementation and verification boundary

The Web navigation, submodule descriptions and baseline role visibility are derived from the OVA `CompanyModuleCatalog` and `CompanyPermissionMap`. The Company Admin CRUD table lists all 52 catalogue scopes, including finance journal/bill/invoice workspaces that share the OVA Finance landing route. It shows conservative default rights inferred from the built-in role grants; company-customised roles remain authoritative only in each customer's OVA database.

The Web workspace uses synthetic data and intentionally has no Create, Update, Delete, approval, restore, network configuration, email/SMS, scheduler, or licensing execution capability. A visible permission row is an explanation of baseline OVA behaviour, not a remote entitlement check and not evidence that a live appliance operation has succeeded.
