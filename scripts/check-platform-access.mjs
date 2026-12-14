import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const portalRoutes = [
  "../app/api/portal/checkout/cancel/route.ts",
  "../app/api/portal/checkout/paypal/capture/route.ts",
  "../app/api/portal/checkout/route.ts",
  "../app/api/portal/license-requests/route.ts",
  "../app/api/portal/licenses/[id]/key/route.ts",
  "../app/api/portal/licenses/route.ts",
  "../app/api/portal/overview/route.ts",
  "../app/api/portal/payments/receipt/route.ts",
  "../app/api/portal/payments/route.ts",
  "../app/api/portal/users/[id]/reset-password/route.ts",
  "../app/api/portal/users/[id]/route.ts",
  "../app/api/portal/users/route.ts",
];
const adminPages = [
  "../app/platform/companies/page.tsx",
  "../app/platform/licenses/page.tsx",
  "../app/platform/payments/page.tsx",
  "../app/platform/plans/page.tsx",
  "../app/platform/settings/page.tsx",
  "../app/platform/team/page.tsx",
  "../app/platform/evaluation/page.tsx",
];
const [platformAuth, platformLayout, platformHome, supportPage, settingsRoute, portalPage, portalSignIn, ...routeFiles] =
  await Promise.all([
    read("../lib/platform-auth.ts"),
    read("../app/platform/layout.tsx"),
    read("../app/platform/page.tsx"),
    read("../app/platform/support/page.tsx"),
    read("../app/api/platform/settings/route.ts"),
    read("../app/portal/page.tsx"),
    read("../app/portal/signin/page.tsx"),
    ...portalRoutes.map(read),
  ]);
const adminFiles = await Promise.all(adminPages.map(read));

assert.match(platformAuth, /pu\.company_id=\$2/, "portal identity must remain bound to its company");
assert.match(platformAuth, /pu\.is_active=TRUE AND pc\.status='active'/, "disabled portal users and companies must lose access immediately");
assert.match(platformAuth, /sessionIssuedAt/, "portal sessions must be invalidated after account updates");
assert.match(platformLayout, /isPlatformUser/, "platform routes must require a platform identity");
assert.match(platformLayout, /isPortalUser[\s\S]*redirect\("\/portal"\)/, "portal users must not enter the platform workspace");
assert.match(platformHome, /roleCode!==\"super_admin\"/, "platform home must be super-admin only");
assert.match(supportPage, /getPlatformUser\("tickets\.read"\)/, "support staff must be permission-scoped");
assert.match(settingsRoute, /user\.roleCode !== "super_admin"/, "platform settings API must be super-admin only");
assert.match(portalPage, /redirect\("\/portal\/signin"\)/, "unauthenticated portal visitors must reach the portal sign-in");
assert.match(portalSignIn, /audience="portal"/, "portal sign-in must use the portal audience");
for (const [index, source] of adminFiles.entries()) {
  assert.match(source, /roleCode\s*!==\s*"super_admin"/, `platform admin page ${adminPages[index]} must be super-admin only`);
}
for (const [index, source] of routeFiles.entries()) {
  assert.ok(source.includes("getPortalUser("), `portal API ${portalRoutes[index]} must revalidate the portal session`);
  assert.ok(source.includes("company_id") || source.includes("companyId"), `portal API ${portalRoutes[index]} must carry a company scope`);
}

console.log("Platform admin and customer portal access-contract checks passed.");
