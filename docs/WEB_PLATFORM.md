# ANERP Web Platform Architecture

## Project split
This repository owns the online Next.js/Vercel platform. The separate `ANERP` repository owns the Laravel production ERP, on-premises database, OVA and ESXi installation. They share design and user experience standards, not deployment runtimes or production databases.

## User documentation
Use [the Web Platform User Guide](WEB_USER_GUIDE.md) for public onboarding, company portal, subscription/licence, payment, support, evaluation and account-boundary procedures. Use the [OVA ERP User Guide](https://github.com/cndrihX/ANERP/blob/main/docs/ERP_USER_GUIDE.md) for operational workflows inside the customer ERP. The OVA's `CompanyModuleCatalog` remains the canonical functional hierarchy and permission source; the Web demo is a synthetic read-only representation.

## Account audiences
- **Platform:** `/platform-login` → `/platform`. Super-admin controls central registration, licences, payments, evaluation requests and support. Delegated sub-admins must be restricted to explicitly granted support functions.
- **Buyer/client:** `/portal/signin` → `/portal`. Company contacts manage registration, the single company-wide subscription, payment, receipts, tickets and notifications.
- **Evaluation:** `/demo/request-access`, then `/demo/signin` → `/dashboard`. Accounts are approved, role-scoped, time-limited, read-only and isolated to the synthetic demo tenant.

## Central online data
The online database stores platform accounts, verification, legal company identity, TIN and document metadata, licence/installation state, plans, orders, payment and webhook state, support tickets/time, notifications, evaluation and platform audit.

It must not store production general ledger, inventory ledger, AP/AR, purchase orders, sales transactions, employee records, payroll or other operational customer ERP data. Such records remain in each company's on-premises OVA database.

Company documents and payment receipts must use private object storage and authenticated access, not public web assets. Server-side database credentials and signing/payment secrets must never be exposed to browser code.

## Payment and licence lifecycle
A client payment is associated with the buyer account and a company branch. Payment becomes verified only after authorised super-admin confirmation or a verified provider webhook. Issuance/renewal must be idempotent and auditable, deliver the new activation material to the client email, and send the selected email/SMS notification. The OVA unlocks licensed modules only after signed-entitlement validation.

## UI consistency
The online preview and OVA must preserve the same layouts, navigation, design tokens and representative workflows. Visual consistency must not couple either production backend to the other's database.

## Staff onboarding and role-to-route access

The evaluation dashboard shows the module/submodule visibility produced by the demo session's assigned baseline role. It is not the staff administration system and cannot create employees or change access.

In the live customer OVA, Company Administration is the source of truth for staff login access:

1. A Company Owner or delegated Company Administrator invites a staff member and selects the required system access role before the invitation is sent.
2. On acceptance, the company membership is created with that selected role. Registered permissions determine both navigation visibility and server-side route access. HR Staff, HR Manager, HR HOD, Payroll Manager and Payroll HOD therefore receive different route sets according to their role grants.
3. HR creates the employment record and links it to the active company login. The employee record displays the current membership role; linking the record does not grant or change permissions.
4. Department and job-title values are descriptive HR data, not authorization inputs. An employee record without a linked active login cannot sign in or open ERP modules.

The Web demo intentionally uses a read-only synthetic tenant and baseline role profiles only. Customer-specific role names and permission changes remain local to each OVA and are not synchronised to this web test environment.
