import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const requiredFiles = [
  "../app/portal/paypal-return/page.tsx",
  "../components/PaypalReturnHandler.tsx",
  "../app/api/portal/checkout/cancel/route.ts",
  "../app/api/support/tickets/[id]/billing-consent/route.ts",
  "../app/api/portal/users/route.ts",
  "../app/api/portal/users/[id]/route.ts",
  "../app/api/portal/users/[id]/reset-password/route.ts",
  "../components/PortalUserManagement.tsx",
];
for (const path of requiredFiles) await access(new URL(path, import.meta.url));

const [auth, checkout, stripe, portal, ticketList, ticketPatch, messages, time, consent, plans, users, paypalReturn, termsRoute, activation, licenseTermsMigration] = await Promise.all([
  read("../lib/platform-auth.ts"),
  read("../app/api/portal/checkout/route.ts"),
  read("../app/api/webhooks/stripe/route.ts"),
  read("../components/PortalDashboard.tsx"),
  read("../app/api/support/tickets/route.ts"),
  read("../app/api/support/tickets/[id]/route.ts"),
  read("../app/api/support/tickets/[id]/messages/route.ts"),
  read("../app/api/support/tickets/[id]/time/route.ts"),
  read("../app/api/support/tickets/[id]/billing-consent/route.ts"),
  read("../app/api/licensing/plans/route.ts"),
  read("../app/api/portal/users/route.ts"),
  read("../app/portal/paypal-return/page.tsx"),
  read("../app/api/licensing/terms/route.ts"),
  read("../app/api/licensing/activate/route.ts"),
  read("../sql/migrations/2026_12_15_000011_company_wide_license_terms.sql"),
]);

assert.match(auth, /pu\.is_active=TRUE AND pc\.status='active'/, "Buyer sessions must revalidate active portal user and company");
assert.match(auth, /sessionIssuedAt/, "Password or role changes must invalidate previously issued portal sessions");
assert.match(checkout, /portal\/paypal-return\?payment_id=/, "PayPal checkout must return to the buyer capture page");
assert.match(paypalReturn, /returnTo=.*portal-paypal-return|paypal-return/, "Reauthentication must preserve the PayPal order return route");
assert.match(checkout, /checkout=cancelled&payment_id=/, "Checkout cancel returns must carry their local payment ID");
assert.match(stripe, /checkout\.session\.expired/, "Expired Stripe checkout must release the pending-payment lock");
assert.match(portal, /\/api\/portal\/checkout\/cancel/, "Buyer dashboard must reconcile cancelled checkout returns");
assert.match(portal, /paypalPrice/, "Buyer dashboard must display PayPal-specific plan pricing");
assert.match(portal, /\/messages/, "Buyer dashboard must expose ticket conversation and replies");
assert.match(portal, /billing-consent/, "Buyer dashboard must expose explicit billable-support consent");
assert.match(ticketList, /SUPPORT_TICKET_BILLABLE_CONSENT/, "Ticket listings must reflect recorded buyer consent");
assert.match(ticketPatch, /customer must explicitly approve billable support/i, "Platform staff cannot enable billable work without buyer consent");
assert.match(messages, /status IN \('waiting_customer','resolved'\)/, "A buyer reply must reopen resolved tickets");
assert.match(time, /\["resolved","closed"\]/, "Support time entries must be blocked on resolved/closed tickets");
assert.match(consent, /agreeToBillable!==true/, "Billable consent endpoint must require an explicit affirmative action");
assert.match(plans, /paymentSettings\.paypalEnabled/, "Provider availability must reflect stored platform settings");
assert.match(users, /portal\.roleCode!=="company_admin"/, "Only a company administrator can provision portal users");
assert.match(portal, /PortalUserManagement/, "Buyer dashboard must include portal user management");
assert.match(termsRoute, /termsVersion: "2026-12-15"/, "The legal terms endpoint must publish the company-wide licensing version");
assert.match(activation, /termsVersion !== "2026-12-15"/, "Activation must require the current legal terms version");
assert.match(licenseTermsMigration, /one company-wide subscription covers all operating branches/i, "Published terms must describe one company-wide subscription");
assert.doesNotMatch(licenseTermsMigration, /Every additional branch requires its own licence|Each branch has a separate subscription/i, "Published terms must not reintroduce branch-based licensing");

console.log("Buyer portal release regression checks passed.");
