import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const manifest = JSON.parse(await readFile(resolve(root, "lib/ova-demo-catalog.json"), "utf8"));
const access = await readFile(resolve(root, "lib/access-control.ts"), "utf8");
const data = await readFile(resolve(root, "lib/dashboard-data.ts"), "utf8");
const fixtures = await readFile(resolve(root, "lib/ova-demo-fixtures.ts"), "utf8");
const view = await readFile(resolve(root, "components/DemoModuleView.tsx"), "utf8");
const shell = await readFile(resolve(root, "components/DashboardShell.tsx"), "utf8");
const migration = await readFile(resolve(root, "sql/migrations/2026_12_11_000005_demo_staff_workflows.sql"), "utf8");
const merchandisingMigration = await readFile(resolve(root, "sql/migrations/2026_12_11_000006_demo_merchandising_workflows.sql"), "utf8");
const merchandisingApprovalHardening = await readFile(resolve(root, "sql/migrations/2026_12_11_000007_require_merchandising_approval_dual_grants.sql"), "utf8");
const merchandisingSeed = await readFile(resolve(root, "sql/seeds/2026_12_11_demo_merchandising_staff.sql"), "utf8");
const actionApi = await readFile(resolve(root, "app/api/demo/actions/route.ts"), "utf8");
const actionPanel = await readFile(resolve(root, "components/DemoActionPanel.tsx"), "utf8");
const signIn = await readFile(resolve(root, "components/SignInPageShell.tsx"), "utf8");
const seed = await readFile(resolve(root, "sql/seeds/2026_12_11_demo_evaluation_staff.sql"), "utf8");
const auth = await readFile(resolve(root, "auth.ts"), "utf8");
const retailPosSeed = await readFile(resolve(root, "sql/seeds/2026_12_12_demo_retail_pos_staff.sql"), "utf8");
const scannerMigration = await readFile(resolve(root, "sql/migrations/2026_12_12_000008_demo_scanner_test_environment.sql"), "utf8");
const scannerApi = await readFile(resolve(root, "app/api/demo/scanner-test/route.ts"), "utf8");
const mobileScannerLogin = await readFile(resolve(root, "app/api/mobile/v1/demo/scanner/login/route.ts"), "utf8");
const mobileScannerApi = await readFile(resolve(root, "app/api/mobile/v1/demo/scanner/route.ts"), "utf8");
const mobileScannerMigration = await readFile(resolve(root, "sql/migrations/2026_12_12_000009_demo_scanner_mobile_auth.sql"), "utf8");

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
  // Each supported fixture key is looked up through the generic server-side loader.
  if (!data.includes("getOvaDemoFixture")) failures.push("Dashboard does not load OVA fixtures");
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

if (!access.includes('evaluation_admin: { label: "Test Company Administrator"')
    || !access.includes("function isDemoReadOnlyRole")
    || !access.includes('return roleCode === "evaluation_admin"')) {
  failures.push("The Test Company Administrator must be an explicit read-only evaluation role");
}
for (const profile of ["payroll_finance_liaison", "sales_finance_liaison", "employee_self_service"]) {
  if (!access.includes(profile)) failures.push(`Missing test-company role profile: ${profile}`);
  if (!seed.includes(profile) && profile !== "employee_self_service") failures.push(`Missing seeded account role: ${profile}`);
}
for (const field of ["finance.overview.view", "finance.payments.view", "finance.invoices.view", "finance.receipts.view", "finance.statements.view"]) {
  if (!access.includes(field)) failures.push(`Missing granular Finance cross-module permission: ${field}`);
}
if (!migration.includes("demo_action_records") || !migration.includes("demo_action_events")
    || !migration.includes("anerp_demo_record_action") || !migration.includes("anerp_web_readonly")) {
  failures.push("Missing isolated, database-guarded evaluation action ledger or least-privilege runtime grant");
}
if (!actionApi.includes("anerp_demo_record_action") || !actionApi.includes("isDemoReadOnlyRole")) {
  failures.push("Evaluation action API must enforce server-side role and database permissions");
}
if (!actionPanel.includes("Evaluation workflow sandbox") || !actionPanel.includes("Post to demo ledger")) {
  failures.push("Module pages do not render the role-based evaluation workflow controls");
}

if (!fixtures.includes('"merchandising.campaigns"')) {
  failures.push("Missing synthetic Merchandising campaigns and assortment fixture");
}
if (!access.includes('child("merchandising", "campaigns"')
    || !access.includes('merchandising_hod: { label: "Merchandising HOD"')
    || !access.includes('merchandising_manager: { label: "Merchandising Manager"')
    || !access.includes('merchandising_staff: { label: "Merchandising Staff"')) {
  failures.push("Merchandising campaign navigation or HOD/Manager/Staff role profiles are missing");
}
if (!actionApi.includes('merchandising: ["campaigns"]')
    || !actionApi.includes("anerp_demo_merchandising_action")) {
  failures.push("Merchandising API must route only the campaigns submodule through its guarded database workflow");
}
if (!merchandisingMigration.includes("anerp_demo_merchandising_action")
    || !merchandisingMigration.includes("merchandising.approve")
    || !merchandisingMigration.includes("approval.manage.merchandising")
    || !merchandisingMigration.includes("v_creator=p_actor_user_id")
    || !merchandisingMigration.includes("evaluation_admin")
    || !merchandisingApprovalHardening.includes("v_role_code NOT IN ('owner','admin')")
    || !merchandisingApprovalHardening.includes("permission_code='approval.manage.merchandising'")) {
  failures.push("Merchandising SQL workflow must enforce dual approval grants, separation of duties and read-only evaluation admin");
}
for (const email of ["merchandising.hod@anerp.test", "merchandising.manager@anerp.test", "merchandising.staff@anerp.test"]) {
  if (!merchandisingSeed.includes(email)) failures.push(`Missing synthetic Merchandising seed account: ${email}`);
}
if (!merchandisingSeed.includes("'merchandising','campaigns'")) {
  failures.push("Missing isolated synthetic starter Merchandising campaign");
}

if (!signIn.includes("evaluation.admin@anerp.test") || !signIn.includes("employee.selfservice@anerp.test")
    || !signIn.includes("ANERP-Eval-2026!")) {
  failures.push("Evaluation sign-in page is missing the published test-company credentials");
}
const milestoneThreeEmails = [
  "warehouse.hod@anerp.test", "warehouse.manager@anerp.test",
  "it.hod@anerp.test", "it.manager@anerp.test", "it.staff@anerp.test",
  "audit.hod@anerp.test", "audit.manager@anerp.test", "audit.staff@anerp.test",
];
for (const email of milestoneThreeEmails) {
  if (!seed.includes(email) || !signIn.includes(email)) failures.push(`Missing Milestone 3 departmental evaluation account: ${email}`);
}
for (const role of ["it_hod", "it_manager", "it_staff", "audit_hod", "audit_manager", "audit_staff", "warehouse_hod", "warehouse_manager", "warehouse_staff"]) {
  if (!access.includes(`${role}: {`)) failures.push(`Missing departmental access profile: ${role}`);
}
if (!seed.includes("'payroll.hod@anerp.test','Ruth Baining','payroll_hod',NULL,'EVAL-PAY-001','Finance','Payroll HOD'")
    || !signIn.includes('Department</th>') || !signIn.includes('evaluationDepartment(account.email)')) {
  failures.push("Payroll must be grouped under Finance and evaluation accounts must display their department.");
}
if (!seed.includes("'warehouse.staff@anerp.test','Mary Wali','warehouse_staff',NULL,'EVAL-WH-003','Warehouse','Warehouse Staff'")) {
  failures.push("Warehouse Staff must be assigned to the Warehouse department, not Inventory.");
}
if (!auth.includes("c.is_demo = TRUE AND c.slug = 'kumul-trade-demo'")) {
  failures.push("Synthetic demo authentication must be restricted to the canonical demo tenant.");
}
if (!auth.includes('id: "sandbox"') || !auth.includes('userType: "sandbox"') || !auth.includes("/api/v1/sandbox/session")) {
  failures.push(".test preview sandboxes must use the separate ANERP sandbox credentials/session provider.");
}
const retailPosEmails = [
  "retail.hod@anerp.test", "retail.manager@anerp.test", "retail.assistant.manager@anerp.test",
  "retail.supervisor@anerp.test", "retail.staff@anerp.test", "retail.merchandising.staff@anerp.test",
  "retail.stock.controller@anerp.test", "retail.returns@anerp.test",
  "pos.manager@anerp.test", "pos.supervisor@anerp.test", "pos.senior.cashier@anerp.test",
  "pos.cashier@anerp.test", "pos.auditor@anerp.test",
];
for (const email of retailPosEmails) {
  if (!retailPosSeed.includes(email) || !signIn.includes(email)) failures.push(`Missing Retail/POS evaluation account: ${email}`);
}
const listedEvaluationEmails = [...signIn.matchAll(/email:\s*"([^"]+@anerp\.test)"/g)].map((match) => match[1]);
if (new Set(listedEvaluationEmails).size !== listedEvaluationEmails.length) {
  failures.push("Evaluation sign-in list contains duplicate account emails");
}
for (const role of ["retail_hod", "retail_manager", "retail_stock_controller", "pos_manager", "pos_supervisor", "pos_cashier", "pos_auditor"]) {
  if (!access.includes(`${role}: {`)) failures.push(`Missing Retail/POS access profile: ${role}`);
}
if (!scannerMigration.includes("demo_scanner_test_sessions")
    || !scannerMigration.includes("demo_scanner_test_items")
    || !scannerMigration.includes("demo_scanner_test_scans")
    || !scannerMigration.includes("scanner_test_enabled")) {
  failures.push("Missing isolated barcode scanner test schema and company-level enable setting");
}
for (const action of ['action === "start"', 'action === "scan"', 'action === "close"']) {
  if (!scannerApi.includes(action)) failures.push(`Missing scanner test API action: ${action}`);
}
if (!scannerApi.includes("inventory.barcode.manage")
    || !scannerApi.includes("c.slug='kumul-trade-demo'")) {
  failures.push("Scanner test API must enforce barcode permissions and the isolated demo tenant");
}

if (!seed.includes("payroll.finance@anerp.test") || !seed.includes("sales.finance@anerp.test")
    || !seed.includes("employee.selfservice@anerp.test")) {
  failures.push("Evaluation seed is missing the cross-module or self-service test accounts");
}


if (failures.length) {
  console.error("OVA dashboard parity check failed:");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exitCode = 1;
} else {
  console.log(`OVA dashboard parity check passed: ${manifest.modules.length} modules, ${checkedSubmodules} OVA submodules, ${requiredFixtureViews.length} supplemental fixtures, and role-gated test workflows.`);
  console.log(`Source: ${manifest.sourceRepository}@${manifest.sourceCommit} (${manifest.sourcePath})`);
}
