import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [settings, settingsRoute, panel, licensing, activate, validate, checkout] = await Promise.all([
  read("../lib/platform-settings.ts"),
  read("../app/api/platform/settings/route.ts"),
  read("../components/PlatformSettingsPanel.tsx"),
  read("../lib/licensing.ts"),
  read("../app/api/licensing/activate/route.ts"),
  read("../app/api/licensing/validate/route.ts"),
  read("../app/api/portal/checkout/route.ts"),
]);

assert.match(settings, /normalizePublicBaseUrl/, "stored platform URLs must be normalized and validated");
assert.match(settings, /url\.protocol !== "https:"/, "platform base URL must require HTTPS");
assert.match(settings, /licenseActivationUrl:/, "admin-safe settings must expose the activation endpoint");
assert.match(settings, /licenseValidationUrl:/, "admin-safe settings must expose the validation endpoint");
assert.match(settings, /stripeWebhookUrl:/, "admin-safe settings must expose the Stripe webhook endpoint");
assert.match(settings, /paypalWebhookUrl:/, "admin-safe settings must expose the PayPal webhook endpoint");
assert.match(settingsRoute, /getPlatformUser\(\)/, "settings writes must require a platform session");
assert.match(settingsRoute, /user\.roleCode !== "super_admin"/, "only the platform super-admin may change the canonical URL");
assert.match(settingsRoute, /section === "endpoints"/, "endpoint settings must be persisted");
assert.match(settingsRoute, /confirmOvaIssuerUpdate !== true/, "issuer changes must require explicit migration confirmation");
assert.match(settingsRoute, /requiresOvaEnvironmentSync: true/, "endpoint changes must be auditable as requiring OVA environment updates");
assert.match(panel, /active === "endpoints"/, "the super-admin panel must expose endpoint controls");
assert.match(panel, /ANERP_LICENSE_URL/, "the UI must explain the OVA issuer migration requirement");
assert.match(panel, /Stripe webhook[\s\S]*PayPal webhook/, "the UI must show payment-provider webhook destinations");
assert.match(licensing, /issuer\.replace/, "signed entitlements must use the selected canonical issuer");
assert.match(activate, /getPlatformRuntimeSettings\(\)[\s\S]*signLicenseEntitlement/, "activation must sign with the configured issuer");
assert.match(validate, /getPlatformRuntimeSettings\(\)[\s\S]*signLicenseEntitlement/, "renewal validation must sign with the configured issuer");
assert.match(checkout, /platformSettings\.endpoints\.publicBaseUrl/, "payment success/cancel redirects must use the configured canonical domain");

console.log("Platform endpoint and licensing-issuer contract checks passed.");
