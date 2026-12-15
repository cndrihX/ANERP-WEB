import { test, expect } from "@playwright/test";

const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET || "";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "https://anerp-web-git-feat-sandbox-session-lifecycle-casndrih.vercel.app";
const deploymentHost = new URL(baseURL).hostname;
const protectedHeaders = () => ({
  "x-vercel-protection-bypass": bypassSecret,
  accept: "application/json",
});

test.beforeEach(async ({ page }) => {
  if (!/^[A-Za-z0-9]{32}$/.test(bypassSecret)) {
    throw new Error("VERCEL_AUTOMATION_BYPASS_SECRET must be supplied by the protected CI secret store.");
  }

  // Inject the protected-deployment bypass only to the exact ANERP Preview
  // hostname. It is never forwarded to Google, Stripe, or another origin.
  await page.route("**/*", async (route) => {
    const requestUrl = new URL(route.request().url());
    if (requestUrl.hostname !== deploymentHost) {
      await route.continue();
      return;
    }
    await route.continue({
      headers: {
        ...route.request().headers(),
        "x-vercel-protection-bypass": bypassSecret,
      },
    });
  });
});

test("commercial proposal queue route enforces platform sign-in", async ({ page }) => {
  const response = await page.goto("/platform/commercial-proposals", { waitUntil: "domcontentloaded" });
  expect(response, "the protected preview must return an application response").not.toBeNull();
  expect(response!.status()).toBeLessThan(500);
  await expect(page).toHaveURL(/\/platform-login(?:[?#]|$)/);
  await expect(page.locator("body")).not.toContainText(/Application error|Internal Server Error/i);
});

test("the customer portal sign-in page is rendered", async ({ page }) => {
  const response = await page.goto("/portal/signin", { waitUntil: "domcontentloaded" });
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator("input[type=email]")).toBeVisible();
  await expect(page.locator("input[type=password]")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/Application error|Internal Server Error/i);
});

test("the Super Admin sign-in page is rendered", async ({ page }) => {
  const response = await page.goto("/platform-login", { waitUntil: "domcontentloaded" });
  expect(response).not.toBeNull();
  expect(response!.status()).toBeLessThan(400);
  await expect(page.locator("input[type=email]")).toBeVisible();
  await expect(page.locator("input[type=password]")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/Application error|Internal Server Error/i);
});

test("proposal queue API refuses anonymous callers without exposing proposal data", async ({ page }) => {
  const response = await page.request.get("/api/platform/commercial-proposals", { headers: protectedHeaders() });
  expect(response.status()).toBe(403);
  const body = await response.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("proposals");
});

test("commercial pricing API refuses anonymous callers without exposing price data", async ({ page }) => {
  const response = await page.request.get("/api/platform/commercial-pricing", { headers: protectedHeaders() });
  expect(response.status()).toBe(403);
  const body = await response.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("prices");
});

test("portal blueprint catalogue and proposal history require a client session", async ({ page }) => {
  const catalogue = await page.request.get("/api/portal/blueprints", { headers: protectedHeaders() });
  expect(catalogue.status()).toBe(401);
  expect(await catalogue.json()).toHaveProperty("error");

  const proposals = await page.request.get("/api/portal/commercial-proposals", { headers: protectedHeaders() });
  expect(proposals.status()).toBe(401);
  const body = await proposals.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("proposals");
});

test("portal proposal submission rejects anonymous callers without creating a proposal", async ({ page }) => {
  const response = await page.request.post("/api/portal/commercial-proposals", {
    headers: protectedHeaders(),
    data: {},
  });
  expect(response.status()).toBe(403);
  expect(await response.json()).toHaveProperty("error");
});

test("portal receipt and proposal-payment uploads reject anonymous callers", async ({ page }) => {
  const receipt = await page.request.post("/api/portal/payments/receipt", {
    headers: protectedHeaders(),
  });
  expect(receipt.status()).toBe(403);

  const proposalPayment = await page.request.post("/api/portal/commercial-proposals/00000000-0000-4000-8000-000000000001/payment", {
    headers: protectedHeaders(),
    data: { provider: "stripe" },
  });
  expect(proposalPayment.status()).toBe(403);
});

test("portal signed deliverables remain private before authentication", async ({ page }) => {
  const response = await page.request.get(
    "/api/portal/commercial-proposals/00000000-0000-4000-8000-000000000001/artifacts?file=blueprint",
    { headers: protectedHeaders() },
  );
  expect(response.status()).toBe(401);
  expect(await response.json()).toHaveProperty("error");
});

test("commercial OVA claim endpoint rejects an empty registration without creating a licence binding", async ({ page }) => {
  const response = await page.request.post("/api/licensing/claim-commercial", {
    headers: protectedHeaders(),
    data: {},
  });
  expect(response.status()).toBe(400);
  const body = await response.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("entitlementToken");
  expect(body).not.toHaveProperty("activationSecret");
});

test("licence register and mutations reject anonymous callers", async ({ page }) => {
  const register = await page.request.get("/api/platform/licenses", { headers: protectedHeaders() });
  expect(register.status()).toBe(403);
  expect(await register.json()).toHaveProperty("error");

  const issue = await page.request.post("/api/platform/licenses", {
    headers: protectedHeaders(),
    data: {},
  });
  expect(issue.status()).toBe(403);

  const suspend = await page.request.patch(
    "/api/platform/licenses/00000000-0000-4000-8000-000000000001",
    { headers: protectedHeaders(), data: { action: "suspend" } },
  );
  expect(suspend.status()).toBe(403);
});

test("Super Admin proposal review and payment verification reject anonymous callers", async ({ page }) => {
  const review = await page.request.patch(
    "/api/platform/commercial-proposals/00000000-0000-4000-8000-000000000001",
    { headers: protectedHeaders(), data: { action: "approve" } },
  );
  expect(review.status()).toBe(403);

  const verify = await page.request.patch(
    "/api/platform/commercial-proposals/00000000-0000-4000-8000-000000000001/payment",
    { headers: protectedHeaders(), data: { action: "verify" } },
  );
  expect(verify.status()).toBe(403);
});

test("the browser checks do not leak internal errors on the platform login view", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/platform-login", { waitUntil: "networkidle" });
  await expect(page.locator("input[type=password]")).toBeVisible();
  expect(errors, "the sign-in page should not emit uncaught browser errors").toEqual([]);
});
