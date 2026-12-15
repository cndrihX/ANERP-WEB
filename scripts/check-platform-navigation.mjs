import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const shell = await readFile(new URL("../components/PlatformShell.tsx", import.meta.url), "utf8");
const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

assert.match(shell, /fixed inset-y-0 left-0[\s\S]*w-\[270px\]/, "platform navigation must use the same persistent desktop drawer pattern as the evaluation workspace");
assert.match(shell, /lg:pl-\[270px\]/, "main content must reserve space for the desktop drawer");
assert.match(shell, /mobileOpen &&[\s\S]*lg:hidden/, "mobile navigation must render as an overlay drawer");
assert.match(shell, /aria-label="Open navigation"/, "mobile navigation must have an accessible open control");
assert.match(shell, /aria-label="Close navigation"/, "mobile navigation must have an accessible close control");
assert.match(shell, /setMobileOpen\(false\)/, "navigation must close after selecting a route");
assert.match(shell, /isAdmin \|\| !item\.admin/, "support sub-admin visibility rules must remain enforced");
assert.match(shell, /pathname\.startsWith\(href \+ "\/"\)/, "nested platform routes must keep their parent drawer item active");
assert.match(shell, /aria-current=\{active \? "page" : undefined\}/, "the active navigation route must be exposed accessibly");
assert.match(shell, /border-slate-200\/80 bg-white/, "desktop drawer must use the evaluation dashboard's light surface");
assert.match(shell, /border-slate-100 px-5/, "drawer header must use the evaluation dashboard's light divider");
assert.match(shell, /bg-blue-50 text-blue-700/, "active drawer items must use the evaluation dashboard's blue active state");
assert.match(shell, /text-slate-600 hover:bg-slate-50/, "inactive drawer items must use the evaluation dashboard's slate hover state");
assert.match(shell, /bg-white\/90/, "platform header must use the evaluation dashboard's light translucent header");
const hamburger = shell.match(/aria-label="Open navigation"[\s\S]*?className="([^"]+)"/)?.[1] ?? "";
assert.ok(hamburger.includes("!shadow-none"), "hamburger button must have no default shadow");
assert.ok(hamburger.includes("hover:!shadow-none"), "hamburger button must remain shadowless on hover");
assert.ok(hamburger.includes("active:!shadow-none"), "hamburger button must remain shadowless while pressed");
assert.ok(hamburger.includes("focus:!shadow-none") && hamburger.includes("focus-visible:!shadow-none"), "hamburger button must remain shadowless on keyboard focus");
const shadowUtilities = hamburger.split(/\s+/).filter((utility) => utility.includes("shadow-"));
assert.ok(shadowUtilities.length > 0 && shadowUtilities.every((utility) => utility.endsWith("shadow-none")), "hamburger button must use only explicit no-shadow utilities");
for (const label of ["Overview", "Companies", "Evaluation access", "Licences", "Payments", "Blueprint proposals", "Plans & rates", "Support tickets", "Sub-admins", "System settings"]) {
  assert.ok(shell.includes(label), "platform navigation must retain all existing routes");
}
assert.equal(packageJson.scripts["check:platform-navigation"], "node scripts/check-platform-navigation.mjs");
assert.ok(packageJson.scripts.build.includes("npm run check:platform-navigation"), "the production build must execute the platform navigation regression check");

console.log("Platform navigation passed: evaluation-matched light drawer/header, responsive mobile drawer, shadowless hamburger, role filtering and route coverage.");
