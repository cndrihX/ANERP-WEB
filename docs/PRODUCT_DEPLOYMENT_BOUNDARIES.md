# ANERP product and deployment boundaries

ANERP production ERP is currently an **on-premises product only**, supplied as an OVA for each customer's own VMware ESXi environment. A cloud edition is planned for a future release; it is not currently offered.

The online Vercel platform handles the public homepage, company/client accounts, company registration and verification, central branch licensing, payment review, support, notifications and an isolated product evaluation. It does not host the customer's production ERP database.

## Separate online surfaces

| Route | Audience | Purpose |
|---|---|---|
| `/platform-login` → `/platform` | ANERP super-admin and delegated support staff | Company/branch registration, licences, plans, payment review, evaluation access and platform support |
| `/portal/signin` → `/portal` | Company buyer/client accounts | Registration status, branch licences, renewals, payments, receipts, tickets and notifications |
| `/demo/request-access` | Prospective buyers | Request time-limited evaluation access |
| `/demo/signin` → `/dashboard` | Approved prospects and demo users | Read-only synthetic preview of the OVA UI/workflows |

The evaluation workspace is not a cloud trial ERP. It must contain only synthetic data and must not accept production transactions.

Each company has one subscription/licence covering its registered branches and operating locations. Branch records provide licensing coverage and activation scope; they do not create separate subscriptions. Current plan terms are Quarterly (3 months), Half-Year (6 months) and Annual (12 months). The OVA validates its signed entitlement centrally before unlocking protected ERP modules. Customer operational records stay on premises.

Client onboarding must collect company identity, PNG TIN and registration documents, and verify the account through its email or SMS contact channel before portal access is activated. Payment confirmation is auditable; only a verified payment may trigger licence issuance/renewal and the buyer's preferred notification.
