# ANERP Web Platform Architecture

## Project split
This repository owns the online Next.js/Vercel platform. The separate `ANERP` repository owns the Laravel production ERP, on-premises database, OVA and ESXi installation. They share design and user experience standards, not deployment runtimes or production databases.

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
