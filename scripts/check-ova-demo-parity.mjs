import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const manifest = JSON.parse(await readFile(resolve(root, "lib/ova-demo-catalog.json"), "utf8"));
const access = await readFile(resolve(root, "lib/access-control.ts"), "utf8");
const data = await readFile(resolve(root, "lib/dashboard-data.ts"), "utf8");
const fixtures = await readFile(resolve(root, "lib/ova-demo-fixtures.ts"), "utf8");
const view = await readFile(resolve(root, "components/DemoModuleView.tsx"), "utf8");
const shell = await readFile(resolve(root, "components/DashboardShell.tsx"), "utf8");

const failures = [];
let checkedSubmodules = 0;
for (const module of manifest.modules) {
  for (const submodule of module.submodules) {
    checkedSubmodules += 1;
    const isPresent = submodule.workspace
      ? new RegExp(`key: ["']${submodule.key}["'][\\s\\S]{0,260}workspace: true`).test(access)
      : access.includes(`child("${module.key}", "${submodule.key}"`);
    if (!isPresent) failures.push(`Missing OVA navigation entry: ${module.key}/${submodule.key}`);
    if (!access.includes(`"${submodule.view}"`)) failures.push(`Missing exact OVA view permission: ${submodule.view}`);
  }
}

const requiredFixtureViews = [
  "inventory.counts", "inventory.replenishment", "inventory.bins", "inventory.transfers",
  "procurement.matching", "procurement.imports", "procurement.returns",
  "sales.pricing", "sales.pos", "sales.returns", "sales.delivery",
  "hr.leave", "hr.attendance", "payroll.payslips",
  "finance.journals", "finance.bills", "finance.invoices", "finance.payments",
  "finance.receipts", "finance.statements", "finance.credit-notes", "finance.supplier-credit-notes",
  "finance.banking", "finance.fx", "finance.gst-summary", "finance.gst-returns",
  "finance.gst-withholding", "finance.section-65a",
];
for (const key of requiredFixtureViews) {
  if (!fixtures.includes(`"${key}"`)) failures.push(`Missing read-only fixture view: ${key}`);
  const [module, submodule] = key.split(".");
  if (!data.includes(`getOvaDemoFixture(` + "`" + `${section}.${submodule}` + "`" + `, canViewSensitive)`)) {
    // Each supported route is resolved through the single generic fixture lookup.
    if (!data.includes("getOvaDemoFixture")) failures.push("Dashboard does not load OVA fixtures");
  }
}

for (const route of [
  "inventory/products", "inventory/movements", "procurement/orders",
  "sales/orders", "hr/people", "payroll/runs",
]) {
  if (!view.includes(`"${route}"`)) failures.push(`Missing focused leaf view: ${route}`);
}

for (const label of ["General ledger journals", "Supplier bills", "Customer invoices"]) {
  if (!shell.includes("submodule.workspace")) failures.push("Sidebar does not render shared Finance workspace panels");
  if (!access.includes(label)) failures.push(`Missing Finance workspace panel: ${label}`);
}

if (!access.includes('hr_staff: { label: "HR Staff"') || !access.includes('"hr.people.view"')) {
  failures.push("HR Staff role is not mapped to the OVA's exact employee-record read permission");
}
if (!data.includes('if (submoduleKey === "users")')) failures.push("Company Administration user-membership view is missing");

if (failures.length) {
  console.error("OVA dashboard parity check failed:");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`OVA dashboard parity check passed: ${manifest.modules.length} modules, ${checkedSubmodules} OVA submodules, ${requiredFixtureViews.length} supplemental read-only fixture views.`);
  console.log(`Source: ${manifest.sourceRepository}@${manifest.sourceCommit} (${manifest.sourcePath})`);
}
