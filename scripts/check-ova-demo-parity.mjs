import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const catalog = JSON.parse(await readFile(resolve(root, "lib/ova-demo-catalog.json"), "utf8"));
const access = await readFile(resolve(root, "lib/access-control.ts"), "utf8");
const shell = await readFile(resolve(root, "components/DashboardShell.tsx"), "utf8");
const scannerApi = await readFile(resolve(root, "app/api/demo/scanner-test/route.ts"), "utf8");
const auth = await readFile(resolve(root, "auth.ts"), "utf8");
const expectedModules = catalog.modules;
const failures = [];

const moduleKeys = expectedModules.map((module) => module.key);
if (moduleKeys.length !== 11 || new Set(moduleKeys).size !== moduleKeys.length) {
  failures.push("OVA parity manifest must contain 11 unique business modules.");
}
const submoduleKeys = expectedModules.flatMap((module) => module.submodules.map((submodule) => `${module.key}.${submodule.key}`));
if (submoduleKeys.length !== 54 || new Set(submoduleKeys).size !== submoduleKeys.length) {
  failures.push("OVA parity manifest must contain 54 unique module/submodule pairs.");
}

for (const module of expectedModules) {
  if (!access.includes(`key: "${module.key}"`) || !access.includes(`label: "${module.name}"`)) {
    failures.push(`Dashboard access configuration is missing OVA module ${module.key} (${module.name}).`);
  }
  for (const submodule of module.submodules) {
    const escaped = submodule.key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`key: "${escaped}"[\\s\\S]{0,180}?label: "${submodule.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`);
    if (!pattern.test(access)) {
      failures.push(`Dashboard access configuration is missing OVA submodule ${module.key}.${submodule.key}.`);
    }
    const acceptedViewPermissions = [submodule.view, ...(submodule.legacyView ?? [])];
    for (const permission of acceptedViewPermissions) {
      if (!access.includes(`"${permission}"`)) {
        failures.push(`Dashboard access configuration is missing OVA read permission ${permission}.`);
      }
    }
  }
}

const expectedHelpers = new Set([
  "approvals.inbox",
  "notifications.inbox",
  "company.system-operations",
  "company.audit",
]);
const actualHelpers = new Set((catalog.webOnlyHelpers ?? []).map((item) => `${item.key}.${item.submodule}`));
if (actualHelpers.size !== expectedHelpers.size || [...expectedHelpers].some((item) => !actualHelpers.has(item))) {
  failures.push("WEB-only helper pages must remain explicitly separated from the OVA business-module catalogue.");
}

if (!shell.includes("OVA module hierarchy") || !shell.includes("submodule.workspace")) {
  failures.push("Dashboard shell no longer renders the OVA hierarchy/workspace states.");
}
if (!scannerApi.includes("DEMO_SCANNER_TOKEN") || !scannerApi.includes("readOnly")) {
  failures.push("Scanner preview endpoint must remain isolated and read-only.");
}
if (!auth.includes('id: "sandbox"') || !auth.includes('userType: "sandbox"') || !auth.includes("/api/v1/sandbox/session")) {
  failures.push("Sandbox sign-in must use a separate OVA session provider and audience.");
}

// Compare the WEB manifest against the actual OVA catalog at the exact pinned commit.
// The workflow checks out ANERP_SOURCE_COMMIT into ANERP_OVA_SOURCE_DIR before this script runs.
const ovaSourceDir = process.env.ANERP_OVA_SOURCE_DIR;
if (!ovaSourceDir) {
  failures.push("The exact pinned ANERP OVA source tree was not checked out for parity verification.");
} else {
  const sourceCommit = catalog.sourceCommit;
  if (!/^[0-9a-f]{40}$/.test(sourceCommit)) {
    failures.push("OVA parity manifest sourceCommit must be an immutable 40-character Git commit SHA.");
  } else {
    const actualHead = execFileSync("git", ["-C", ovaSourceDir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (actualHead !== sourceCommit) {
      failures.push(`Checked-out OVA source ${actualHead} does not match manifest pin ${sourceCommit}.`);
    }
  }

  try {
    const sourcePath = resolve(ovaSourceDir, catalog.sourcePath);
    const php = `require $argv[1]; echo json_encode(\\App\\Support\\CompanyModuleCatalog::all(), JSON_THROW_ON_ERROR); `;
    const raw = execFileSync("php", ["-r", php, "--", sourcePath], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 });
    const ovaModules = JSON.parse(raw);
    const actual = ovaModules.map((module) => ({
      key: module.key,
      name: module.name,
      submodules: module.submodules.map((submodule) => ({
        key: submodule.key,
        name: submodule.name,
        view: submodule.view ?? [],
        legacyView: submodule.legacyView ?? [],
      })),
    }));
    const expected = expectedModules.map((module) => ({
      key: module.key,
      name: module.name,
      submodules: module.submodules.map((submodule) => ({
        key: submodule.key,
        name: submodule.name,
        view: [submodule.view],
        legacyView: submodule.legacyView ?? [],
      })),
    }));
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      failures.push("WEB module, submodule, display names, current read permissions or legacy read aliases do not exactly match CompanyModuleCatalog::all() at the pinned OVA commit.");
    }
  } catch (error) {
    failures.push(`Could not load/compare the pinned OVA CompanyModuleCatalog: ${error instanceof Error ? error.message : String(error)}`);
  }
}

if (failures.length) {
  console.error("OVA dashboard parity check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`OVA dashboard parity check passed against ANERP commit ${catalog.sourceCommit}: ${moduleKeys.length} modules, ${submoduleKeys.length} submodules, exact read permissions and legacy aliases.`);
