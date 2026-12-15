import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { calculateCommercialQuote } from "../lib/commercial-pricing-core.mjs";

const catalogue = [
  { item_code: "base_license", description: "Base company licence", unit_price: "1000.00", is_active: true },
  { item_code: "user_seat", description: "Named user", unit_price: "20.00", is_active: true },
  { item_code: "branch", description: "Branch", unit_price: "100.00", is_active: true },
  { item_code: "warehouse", description: "Warehouse", unit_price: "50.00", is_active: true },
  { item_code: "module:hr_payroll", description: "HR and Payroll", unit_price: "30.00", is_active: true },
];
const quote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 12, modules: ["hr_payroll"] }, catalogue);
assert.equal(quote.currency, "PGK");
assert.equal(quote.subtotal, 1480);
assert.equal(quote.gstRate, 0.10);
assert.equal(quote.gstAmount, 148);
assert.equal(quote.totalAmount, 1628);
const sixMonthQuote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 6, modules: ["hr_payroll"] }, catalogue);
assert.equal(sixMonthQuote.subtotal, 740);
assert.equal(sixMonthQuote.gstAmount, 74);
assert.equal(sixMonthQuote.totalAmount, 814);
const twoYearQuote = calculateCommercialQuote({ maxUsers: 10, branchCount: 2, warehouseCount: 1, termMonths: 24, modules: ["hr_payroll"] }, catalogue);
assert.equal(twoYearQuote.subtotal, 2960);
assert.equal(twoYearQuote.gstAmount, 296);
assert.equal(twoYearQuote.totalAmount, 3256);
assert.throws(() => calculateCommercialQuote({ maxUsers: 1, branchCount: 1, warehouseCount: 1, modules: [] }, []), /Pricing is not configured/);
assert.throws(() => calculateCommercialQuote({ maxUsers: 0, branchCount: 1, warehouseCount: 1, modules: [] }, catalogue), /quantities or licence term are invalid/);
assert.throws(() => calculateCommercialQuote({ maxUsers: 1, branchCount: 1, warehouseCount: 1, modules: [] }, [{ item_code: "base_license", description: "Invalid", unit_price: "-1", is_active: true }]), /non-negative/);
console.log("Commercial pricing tests passed: annual PGK rates are prorated to the selected term; 10% GST is calculated in integer cents, and missing rates/invalid quantities fail closed.");


const paymentRoute = await readFile(new URL("../app/api/portal/commercial-proposals/[id]/payment/route.ts", import.meta.url), "utf8");
const stripeWebhook = await readFile(new URL("../app/api/webhooks/stripe/route.ts", import.meta.url), "utf8");
const eftReviewRoute = await readFile(new URL("../app/api/platform/commercial-proposals/[id]/payment/route.ts", import.meta.url), "utf8");
const signedArtifacts = await readFile(new URL("../lib/commercial-artifacts.ts", import.meta.url), "utf8");
const signingCrypto = await readFile(new URL("../lib/platform-crypto.ts", import.meta.url), "utf8");
const platformSettings = await readFile(new URL("../lib/platform-settings.ts", import.meta.url), "utf8");
const commercialMigration = await readFile(new URL("../sql/migrations/2026_12_13_000011_commercial_blueprint_proposals.sql", import.meta.url), "utf8");
assert.ok(paymentRoute.includes("/^\\d{4}-\\d{2}-\\d{2}$/"), "EFT remittance dates must accept real ISO calendar dates.");
assert.ok(paymentRoute.includes('params.set("line_items[0][price_data][currency]","pgk")'), "Stripe Checkout must charge in PGK.");
assert.ok(stripeWebhook.includes("verifyWebhookSignature(raw,signature,secret,300)"), "Stripe webhooks must verify the timestamped signature.");
assert.ok(stripeWebhook.includes('Number(object.amount_total)!==Math.round(Number(proposal.total_amount)*100)'), "Stripe webhook must match the exact approved quote.");
assert.ok(eftReviewRoute.includes("fulfillCommercialProposal(client,id,Number(user.id))"), "Super Admin EFT verification must fulfil the paid proposal.");
assert.ok(signedArtifacts.includes('algorithm: "RS256"') && signedArtifacts.includes("signCommercialArtifact"), "Client artefacts must be RS256-signed.");
assert.ok(signedArtifacts.includes("isCommercialArtifactSignerReady") && paymentRoute.includes("await isCommercialArtifactSignerReady()"), "Payments must fail closed until a valid RSA artefact signer is configured.");
assert.ok(signingCrypto.includes("export async function getEntitlementSigningPrivateKey()") && signingCrypto.includes("staging_entitlement_signing_key"), "Commercial and JWT signing must share the encrypted staging database key store.");
assert.ok(signingCrypto.includes("record.fingerprintSha256Der") && signingCrypto.includes("VERCEL_GIT_COMMIT_REF !== \"feat/sandbox-session-lifecycle\""), "The staging signer must verify the pinned key fingerprint and be branch restricted.");
assert.ok(signedArtifacts.includes("await getEntitlementSigningPrivateKey()") && signedArtifacts.includes("process.env.ANERP_LICENSE_KEY_ID || \"anerp-license-v1\""), "Commercial artefacts must use the stored staging key and the configured OVA key ID.");
assert.ok(platformSettings.includes("isEntitlementSigningKeyReady()"), "Super Admin runtime settings must report the real shared signing-key readiness.");
assert.ok(commercialMigration.includes("GRANT SELECT, INSERT, UPDATE ON TABLE public.commercial_blueprint_proposals TO anerp_web_runtime") && commercialMigration.includes("GRANT USAGE, SELECT ON SEQUENCE public.commercial_payment_events_id_seq TO anerp_web_runtime"), "Migration must grant the runtime only the proposal and payment-event privileges it needs.");
assert.ok(commercialMigration.includes("INSERT INTO public.commercial_blueprint_pricing") && commercialMigration.includes("'base_license','ANERP OVA company-wide annual licence',5400.00"), "Migration must seed the current company-wide annual base rate.");
assert.ok(paymentRoute.includes("function bankInstructionsConfigured()") && paymentRoute.includes("!bankInstructionsConfigured()"), "EFT remittance instructions and proof submission must fail closed when PNG bank details are missing.");
console.log("Commercial flow contract checks passed: ISO EFT dates, PGK Stripe checkout, signed webhook amount verification, Super Admin EFT fulfilment and RS256 artefacts.");

const blueprintProxy = await readFile(new URL("../app/api/portal/blueprints/route.ts", import.meta.url), "utf8");
const proposalRoute = await readFile(new URL("../app/api/portal/commercial-proposals/route.ts", import.meta.url), "utf8");
const ovaApiClient = await readFile(new URL("../lib/anerp-api/client.ts", import.meta.url), "utf8");
const envExample = await readFile(new URL("../.env.example", import.meta.url), "utf8");
assert.ok(ovaApiClient.includes("process.env.ANERP_API_BASE_URL"), "WEB-to-OVA catalogue and validation calls must use ANERP_API_BASE_URL.");
assert.ok(ovaApiClient.includes("validateIndustryBlueprint") && ovaApiClient.includes("/api/v1/blueprints/validate"), "The shared OVA API client must validate submitted blueprint graphs.");
assert.ok(ovaApiClient.includes('url.protocol !== "https:"') && ovaApiClient.includes('redirect: "error"'), "The configured OVA API endpoint must be an HTTPS origin and reject redirects.");
assert.ok(blueprintProxy.includes("getIndustryBlueprints") && !blueprintProxy.includes("ANERP_LICENSE_URL") && !blueprintProxy.includes("anerp-preview.vercel.app"), "The portal catalogue proxy must use the shared OVA API client, never the WEB licensing issuer.");
assert.ok(proposalRoute.includes("validateIndustryBlueprint") && !proposalRoute.includes("ANERP_LICENSE_URL") && !proposalRoute.includes("anerp-preview.vercel.app"), "Proposal submission must validate against the OVA API, not the WEB licensing endpoint.");
assert.ok(envExample.includes("ANERP_API_BASE_URL=") && !/^ANERP_LICENSE_URL=/m.test(envExample), "The WEB environment template must expose the OVA API origin separately and must not define the OVA-only licensing issuer variable.");
console.log("OVA API direction checks passed: WEB calls the OVA using a dedicated HTTPS origin; the OVA licence issuer remains a separate OVA-side setting.");
