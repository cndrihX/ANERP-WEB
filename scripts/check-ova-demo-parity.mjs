import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = process.cwd();
const catalog = JSON.parse(await readFile(resolve(root, "lib/ova-demo-catalog.json"), "utf8"));
const access = await readFile(resolve(root, "lib/access-control.ts"), "utf8");
const scannerApi = await readFile(resolve(root, "app/api/demo/scanner-test/route.ts"), "utf8");
const shell = await readFile(resolve(root, "components/DashboardShell.tsx"), "utf8");
const auth = await readFile(resolve(root, "auth.ts"), "utf8");
const failures = [];
const modules = catalog.modules ?? [];
const moduleKeys = modules.map((module) => module.key);
const submodules = modules.flatMap((module) => module.submodules.map((submodule) => ({ module, submodule })));

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

if (modules.length !== 11 || new Set(moduleKeys).size !== modules.length) {
  failures.push("The OVA business catalogue must contain exactly 11 unique modules.");
}
if (submodules.length !== 54 ||
    new Set(submodules.map(({ module, submodule }) => `${module.key}.${submodule.key}`)).size !== submodules.length) {
  failures.push("The OVA business catalogue must contain exactly 54 unique module/submodule pairs.");
}

for (const module of modules) {
  const modulePattern = new RegExp(
    `key:\\s*"${escapeRegExp(module.key)}"\\s*,\\s*label:\\s*"${escapeRegExp(module.name)}"`,
  );
  if (!modulePattern.test(access)) {
    failures.push(`WEB dashboard is missing OVA module ${module.key} with exact display name "${module.name}".`);
  }

  for (const submodule of module.submodules) {
    const moduleKey = escapeRegExp(module.key);
    const submoduleKey = escapeRegExp(submodule.key);
    const submoduleName = escapeRegExp(submodule.name);
    const childPattern = new RegExp(
      `child\\(\\s*"${moduleKey}"\\s*,\\s*"${submoduleKey}"\\s*,\\s*"${submoduleName}"\\s*,\\s*"[^"]+"\\s*,\\s*(\\[[^\\]]*\\])`,
    );
    const directPattern = new RegExp(
      `\\{\\s*key:\\s*"${submoduleKey}"\\s*,\\s*label:\\s*"${submoduleName}"[\\s\\S]{0,280}?viewPermissions:\\s*(\\[[^\\]]*\\])`,
    );
    const navigationMatch = access.match(childPattern) ?? access.match(directPattern);
    if (!navigationMatch) {
      failures.push(`WEB dashboard is missing OVA submodule ${module.key}.${submodule.key} with exact display name "${submodule.name}".`);
      continue;
    }

    const webReadPermissions = [...navigationMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
    const ovaAcceptedPermissions = [submodule.view, ...(submodule.legacyView ?? [])];
    if (!webReadPermissions.some((permission) => ovaAcceptedPermissions.includes(permission))) {
      failures.push(`WEB submodule ${module.key}.${submodule.key} does not use the OVA current read permission or a documented legacy read alias.`);
    }

    if (submodule.legacyView?.length) {
      const aliasMapStart = access.indexOf("const OVA_LEGACY_VIEW_ALIASES");
      const aliasMapEnd = access.indexOf("export function hasDemoPermission", aliasMapStart);
      const aliasMap = access.slice(aliasMapStart, aliasMapEnd);
      const entryPattern = new RegExp(
        `"${escapeRegExp(submodule.view)}"\\s*:\\s*\\[[^\\]]*\\]`,
      );
      if (!entryPattern.test(aliasMap)) {
        failures.push(`WEB role access does not document the OVA legacy aliases for ${module.key}.${submodule.key}.`);
      } else {
        const entry = aliasMap.match(new RegExp(
          `"${escapeRegExp(submodule.view)}"\\s*:\\s*\\[([^\\]]*)\\]`,
        ))?.[1] ?? "";
        for (const legacyPermission of submodule.legacyView) {
          if (!entry.includes(`"${legacyPermission}"`)) {
            failures.push(`WEB role access is missing legacy alias ${legacyPermission} for ${module.key}.${submodule.key}.`);
          }
        }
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
  failures.push("Dashboard shell no longer renders the OVA hierarchy and shared-workspace states.");
}
if (!scannerApi.includes("session?.user?.isDemo") ||
    !scannerApi.includes("kumul-trade-demo") ||
    !scannerApi.includes("demo_scanner_test_sessions") ||
    !scannerApi.includes("demo_scanner_test_scans") ||
    !scannerApi.includes("company_id=$1")) {
  failures.push("Scanner test API must remain restricted to the synthetic evaluation company and dedicated demo scanner tables.");
}
if (!auth.includes('id: "sandbox"') ||
    !auth.includes('userType: "sandbox"') ||
    !auth.includes("/api/v1/sandbox/session")) {
  failures.push("Sandbox sign-in must use a separate OVA session provider and audience.");
}

// Compare WEB against the exact source revision named by the parity manifest.
// GitHub Actions checks out the immutable commit in advance. Vercel and other
// build hosts fetch that same public commit into an isolated temporary directory.
const sourceCommit = catalog.sourceCommit;
let temporaryOvaDir;
let ovaSourceDir = process.env.ANERP_OVA_SOURCE_DIR;
if (!/^[0-9a-f]{40}$/.test(sourceCommit)) {
  failures.push("OVA parity manifest sourceCommit must be an immutable 40-character Git commit SHA.");
} else {
  try {
    if (!ovaSourceDir) {
      temporaryOvaDir = mkdtempSync(join(tmpdir(), "anerp-ova-parity-"));
      execFileSync("git", ["init", temporaryOvaDir], { stdio: "ignore" });
      execFileSync("git", ["-C", temporaryOvaDir, "remote", "add", "origin", "https://github.com/cndrihX/ANERP.git"], { stdio: "ignore" });
      execFileSync("git", ["-C", temporaryOvaDir, "fetch", "--no-tags", "--depth=1", "origin", sourceCommit], {
        stdio: "inherit",
        timeout: 120_000,
      });
      execFileSync("git", ["-C", temporaryOvaDir, "checkout", "--detach", "FETCH_HEAD"], { stdio: "ignore" });
      ovaSourceDir = temporaryOvaDir;
    }

    const actualHead = execFileSync("git", ["-C", ovaSourceDir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
    if (actualHead !== sourceCommit) {
      throw new Error(`Checked-out OVA source ${actualHead} does not match manifest pin ${sourceCommit}.`);
    }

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
    const expected = modules.map((module) => ({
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
      failures.push("WEB module keys, display names, submodule keys/display names, current read permissions or legacy aliases do not exactly match CompanyModuleCatalog::all() at the pinned OVA commit.");
    }
  } catch (error) {
    failures.push(`Could not load or compare the pinned OVA CompanyModuleCatalog: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (temporaryOvaDir) rmSync(temporaryOvaDir, { recursive: true, force: true });
  }
}

if (failures.length) {
  console.error("OVA dashboard parity check failed:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`OVA dashboard parity check passed against ANERP commit ${catalog.sourceCommit}: ${modules.length} modules, ${submodules.length} submodules, exact display names, current read permissions and legacy aliases.`);
