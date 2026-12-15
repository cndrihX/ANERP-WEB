import { test, expect } from "@playwright/test";

const bypassSecret = process.env.VERCEL_AUTOMATION_BYPASS_SECRET || "";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "https://anerp-web-git-feat-sandbox-session-lifecycle-casndrih.vercel.app";
const deploymentHost = new URL(baseURL).hostname;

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

test("commercial proposal queue route is deployed and enforces platform sign-in", async ({ page }) => {
  const response = await page.goto("/platform/commercial-proposals", { waitUntil: "domcontentloaded" });
  expect(response, "the protected preview must return an application response").not.toBeNull();
  expect(response!.status()).toBeLessThan(500);
  await expect(page).toHaveURL(/\/platform-login(?:[?#]|$)/);
  await expect(page.locator("body")).not.toContainText(/Application error|Internal Server Error/i);
});

test("proposal queue API refuses anonymous callers without exposing proposal data", async ({ page }) => {
  const response = await page.request.get("/api/platform/commercial-proposals", {
    headers: { "x-vercel-protection-bypass": bypassSecret },
  });
  expect(response.status()).toBe(403);
  const body = await response.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("proposals");
});

test("commercial pricing API refuses anonymous callers without exposing price data", async ({ page }) => {
  const response = await page.request.get("/api/platform/commercial-pricing", {
    headers: { "x-vercel-protection-bypass": bypassSecret },
  });
  expect(response.status()).toBe(403);
  const body = await response.json();
  expect(body).toHaveProperty("error");
  expect(body).not.toHaveProperty("prices");
});
