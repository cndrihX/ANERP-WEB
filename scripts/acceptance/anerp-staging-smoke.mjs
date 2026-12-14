import assert from "node:assert/strict";
import { chromium } from "playwright";

const baseUrl = (process.env.ANERP_STAGING_URL || "https://anerp-web-git-feat-sandbox-session-lifecycle-casndrih.vercel.app").replace(/\/+$/, "");
const browser = await chromium.launch({ headless: true });
const vercelBypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET?.trim();
const browserContext = await browser.newContext({
  viewport: { width: 1365, height: 900 },
  ...(vercelBypassSecret
    ? { extraHTTPHeaders: { "x-vercel-protection-bypass": vercelBypassSecret } }
    : {}),
});
const page = await browserContext.newPage();
const results = [];
const credentialResponseStatuses = [];

page.on("response", (response) => {
  if (response.url().includes("/api/auth/callback/credentials")) {
    credentialResponseStatuses.push(response.status());
  }
});

function pass(label) {
  results.push({ label, status: "PASS" });
  console.log(`PASS: ${label}`);
}

async function login(email, sharedPassword) {
  await page.locator('input[type="email"]').fill(email);
  await page.locator('input[type="password"]').fill(sharedPassword);
  await page.getByRole("button", { name: /sign in to ANERP/i }).click();
  try {
    await page.waitForURL((url) => url.pathname === "/dashboard", { timeout: 30_000 });
  } catch {
    const alertText = await page.getByRole("alert").allInnerTexts().catch(() => []);
    const responseStatus = credentialResponseStatuses.at(-1) ?? "not-observed";
    throw new Error(
      `Credentials login for ${email} did not reach /dashboard; currentPath=${new URL(page.url()).pathname}; credentialResponseStatus=${responseStatus}; alert=${alertText.join(" | ") || "none"}`,
    );
  }
  return page.locator("body").innerText();
}

async function logout() {
  await page.getByRole("button", { name: /sign out/i }).click();
  await page.waitForURL((url) => url.pathname === "/demo/signin", { timeout: 20_000 });
}

try {
  await page.goto(`${baseUrl}/demo/signin`, { waitUntil: "domcontentloaded" });
  await page.getByText("Evaluation test accounts", { exact: true }).waitFor();
  assert.match(await page.title(), /Read-only evaluation sign-in/i);

  const runtimeResponse = await page.request.get(`${baseUrl}/api/public/runtime-settings`);
  if (runtimeResponse.ok()) {
    const runtime = await runtimeResponse.json();
    console.log(
      `SIGNIN_RUNTIME_CONFIG credentialsEnabled=${runtime.auth?.credentialsEnabled !== false} verificationEnabled=${runtime.verification?.enabled === true}`,
    );
  } else {
    console.log(`SIGNIN_RUNTIME_CONFIG unavailable status=${runtimeResponse.status()}`);
  }

  const accountsPanel = page.locator("section").filter({ hasText: "Evaluation test accounts" }).first();
  const sharedPassword = (await accountsPanel.locator("code").first().innerText()).trim();
  assert.ok(sharedPassword.length >= 8, "The evaluation account panel did not expose its shared demo password.");
  for (const email of [
    "evaluation.admin@anerp.test",
    "employee.selfservice@anerp.test",
    "finance.gl.staff@anerp.test",
  ]) {
    assert.equal(await accountsPanel.getByText(email, { exact: true }).count(), 1, `Expected test account is missing: ${email}`);
  }
  pass("Public evaluation sign-in and documented test accounts");

  const adminBody = await login("evaluation.admin@anerp.test", sharedPassword);
  assert.match(adminBody, /Test Company Administrator/i);
  assert.match(adminBody, /Read-only test company administration/i);
  const adminButtons = (await page.getByRole("button").allTextContents()).map((text) => text.trim()).filter(Boolean);
  const adminMutationButtons = adminButtons.filter((text) => /\b(create|new|add|approve|reject|delete|activate|complete|submit)\b/i.test(text));
  assert.deepEqual(adminMutationButtons, [], "Read-only evaluation administrator exposes an obvious mutation button.");
  pass("Evaluation administrator signs in with read-only dashboard");

  await logout();
  const employeeBody = await login("employee.selfservice@anerp.test", sharedPassword);
  assert.match(employeeBody, /Employee Self-Service \(test custom role\)/i);
  const employeeNavigation = await page.locator("nav").innerText();
  assert.doesNotMatch(employeeNavigation, /Finance/i, "Employee self-service navigation exposes Finance.");
  pass("Employee self-service role signs in with scoped navigation");

  await logout();
  const financeBody = await login("finance.gl.staff@anerp.test", sharedPassword);
  assert.match(financeBody, /Finance GL Staff/i);
  assert.match(financeBody, /Sensitive details are hidden/i);
  pass("Finance GL staff role signs in with sensitive summary fields hidden");

  await logout();
  await page.goto(`${baseUrl}/platform`, { waitUntil: "domcontentloaded" });
  assert.match(await page.title(), /Platform administration sign-in/i);
  await page.goto(`${baseUrl}/portal/signin`, { waitUntil: "domcontentloaded" });
  assert.match(await page.title(), /Customer portal sign-in/i);
  pass("Platform and customer portal retain separate unauthenticated sign-in surfaces");

  const providersResponse = await page.request.get(`${baseUrl}/api/auth/providers`, {
    headers: vercelBypassSecret
      ? { "x-vercel-protection-bypass": vercelBypassSecret }
      : {},
  });
  assert.equal(providersResponse.status(), 200);
  const providers = await providersResponse.json();
  assert.ok(providers.credentials, "Email/password credentials provider is missing.");
  assert.ok(providers.sandbox, "Sandbox credentials provider is missing.");
  pass("Authentication provider endpoint responds with expected providers");

  console.log(`Staging smoke acceptance completed: ${results.length} checks passed.`);
} finally {
  await browser.close();
}
