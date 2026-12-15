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
for (const label of ["Overview", "Companies", "Evaluation access", "Licences", "Payments", "Blueprint proposals", "Plans & rates", "Support tickets", "Sub-admins", "System settings"]) {
  assert.ok(shell.includes(label), `platform navigation must retain the ${label} route`);
}
assert.equal(packageJson.scripts["check:platform-navigation"], "node scripts/check-platform-navigation.mjs");
assert.ok(packageJson.scripts.build.includes("npm run check:platform-navigation"), "the production build must execute the platform navigation regression check");

console.log("Platform navigation passed: responsive desktop/mobile drawer, role-filtered items, accessible active state, and route coverage.");
