export type DemoModuleKey =
  | "company" | "inventory" | "procurement" | "finance" | "sales"
  | "hr" | "payroll" | "reports" | "integrations";

export type DemoDataKey =
  | DemoModuleKey | "people" | "customers" | "suppliers" | "warehouses";

export type DemoSubmodule = {
  key: string;
  label: string;
  href: string;
  dataSection: DemoDataKey;
  viewPermissions: string[];
  description: string;
};

export type DemoModule = {
  key: DemoModuleKey;
  label: string;
  href: string;
  description: string;
  submodules: DemoSubmodule[];
};

const ALL = ["*"] as const;

/**
 * Baseline profiles mirror CompanyPermissionMap in the on-premises Laravel OVA.
 * The read-only web preview uses the same allow-list but never exposes write actions.
 * A customer-specific role definition remains in that customer's OVA database.
 */
export const DEMO_ROLE_PROFILES: Record<string, { label: string; description: string; permissions: readonly string[] }> = {
  owner: { label: "Company Owner", description: "Full company authority.", permissions: ALL },
  admin: { label: "Company Administrator", description: "Company-wide administration.", permissions: ALL },
  it_manager: { label: "IT Manager", description: "Company users, role definitions, settings, audit and reports.", permissions: ["company.settings.manage", "users.manage", "roles.manage", "audit.view", "reports.view", "reports.export"] },
  finance_hod: { label: "Finance HOD", description: "Finance operations, posting, reconciliation and authorised approvals.", permissions: ["finance.view", "finance.create", "finance.post", "finance.reconcile", "finance.fx.manage", "finance.fx.approve", "procurement.view", "procurement.invoice.match", "procurement.invoice.approve", "reports.view", "reports.export"] },
  finance_manager_gl: { label: "Finance Manager - General Ledger", description: "Finance creation, reconciliation and reporting without final posting approval.", permissions: ["finance.view", "finance.create", "finance.reconcile", "reports.view", "reports.export"] },
  finance_manager_ap: { label: "Finance Manager - Accounts Payable", description: "AP operations and supplier invoice matching.", permissions: ["finance.view", "finance.create", "procurement.view", "procurement.invoice.match", "reports.view"] },
  finance_manager_ar: { label: "Finance Manager - Accounts Receivable", description: "AR and sales visibility with finance creation.", permissions: ["finance.view", "finance.create", "sales.view", "reports.view"] },
  finance_manager: { label: "Finance Manager", description: "Legacy non-approving finance profile.", permissions: ["finance.view", "finance.create", "finance.reconcile", "procurement.view", "procurement.invoice.match", "reports.view", "reports.export"] },
  cost_controller: { label: "Cost Controller", description: "Cross-functional cost visibility and reporting.", permissions: ["finance.view", "inventory.view", "procurement.view", "sales.view", "reports.view", "reports.export"] },
  accountant: { label: "Accountant", description: "Finance preparation and supplier invoice matching.", permissions: ["finance.view", "finance.create", "procurement.view", "procurement.invoice.match", "reports.view", "reports.export"] },
  hr_hod: { label: "HR HOD", description: "HR administration and leave approvals.", permissions: ["hr.view", "hr.manage", "hr.leave.approve", "reports.view", "reports.export"] },
  payroll_hod: { label: "Payroll HOD", description: "Payroll leadership, preparation and payroll approvals.", permissions: ["hr.view", "payroll.view", "payroll.create", "payroll.approve", "reports.view", "reports.export"] },
  hr_payroll_hod: { label: "HR & Payroll HOD", description: "Combined HR and payroll leadership compatibility profile.", permissions: ["hr.view", "hr.manage", "hr.leave.approve", "payroll.view", "payroll.create", "payroll.approve", "reports.view", "reports.export"] },
  hr_manager: { label: "HR Manager", description: "Employee administration and leave operations without leave approval.", permissions: ["hr.view", "hr.manage", "hr.leave.submit", "reports.view"] },
  hr_staff: { label: "HR Staff", description: "HR viewing and leave submission.", permissions: ["hr.view", "hr.leave.submit"] },
  payroll_manager: { label: "Payroll Manager", description: "Payroll preparation without final approval.", permissions: ["hr.view", "payroll.view", "payroll.create", "reports.view"] },
  payroll_staff: { label: "Payroll Staff", description: "Payroll viewing and preparation.", permissions: ["payroll.view", "payroll.create"] },
  employee: { label: "Employee", description: "Employee leave submission only in the live OVA.", permissions: ["hr.leave.submit"] },
  procurement_hod: { label: "Procurement HOD", description: "Purchasing, receiving, PO and invoice approvals.", permissions: ["procurement.view", "procurement.create", "procurement.submit", "procurement.receive", "procurement.approve", "procurement.invoice.match", "procurement.invoice.approve", "inventory.view", "reports.view"] },
  procurement_manager: { label: "Procurement Manager", description: "Purchasing, submission, receiving and invoice matching.", permissions: ["procurement.view", "procurement.create", "procurement.submit", "procurement.receive", "procurement.invoice.match", "inventory.view", "reports.view"] },
  procurement_approver: { label: "Procurement Approver", description: "Approval authority separated from purchase-order creation.", permissions: ["procurement.view", "procurement.approve", "procurement.invoice.approve", "reports.view"] },
  purchasing_staff: { label: "Purchasing Staff", description: "Purchase-order creation and submission.", permissions: ["procurement.view", "procurement.create", "procurement.submit"] },
  merchandising_hod: { label: "Merchandising HOD", description: "Merchandising management and approval permissions.", permissions: ["merchandising.view", "merchandising.create", "merchandising.manage", "merchandising.approve", "inventory.view", "reports.view"] },
  merchandising_manager: { label: "Merchandising Manager", description: "Merchandising management.", permissions: ["merchandising.view", "merchandising.create", "merchandising.manage", "inventory.view", "reports.view"] },
  merchandising_staff: { label: "Merchandising Staff", description: "Merchandising viewing and entry.", permissions: ["merchandising.view", "merchandising.create"] },
  sales_rsm: { label: "Sales Regional Manager", description: "Sales approvals and reporting.", permissions: ["sales.view", "sales.approve", "reports.view", "reports.export"] },
  sales_manager: { label: "Sales Manager", description: "Sales creation, pricing and fulfilment.", permissions: ["sales.view", "sales.create", "sales.fulfill", "sales.pricing.manage", "inventory.view", "reports.view"] },
  sales_staff: { label: "Sales Staff", description: "Sales viewing, entry and fulfilment.", permissions: ["sales.view", "sales.create", "sales.fulfill"] },
  sales_cashier: { label: "Sales Cashier", description: "Point-of-sale operations.", permissions: ["sales.view", "sales.create", "sales.fulfill"] },
  sales_approver: { label: "Sales Approver", description: "Sales approval authority.", permissions: ["sales.view", "sales.approve", "reports.view"] },
  warehouse_hod: { label: "Warehouse HOD", description: "Warehouse, inventory, receiving, dispatch and protected stock approval.", permissions: ["warehouse.view", "warehouse.manage", "warehouse.receive", "warehouse.dispatch", "inventory.view", "inventory.manage", "inventory.receive", "inventory.transfer", "inventory.adjust.approve", "procurement.view", "procurement.receive", "sales.view", "sales.fulfill", "reports.view"] },
  warehouse_manager: { label: "Warehouse Manager", description: "Warehouse and inventory operations without protected adjustment approval.", permissions: ["warehouse.view", "warehouse.manage", "warehouse.receive", "warehouse.dispatch", "inventory.view", "inventory.manage", "inventory.receive", "inventory.transfer", "procurement.view", "procurement.receive", "sales.view", "sales.fulfill", "reports.view"] },
  warehouse_staff: { label: "Warehouse Staff", description: "Warehouse and inventory visibility.", permissions: ["warehouse.view", "inventory.view"] },
  dispatch_staff: { label: "Dispatch Staff", description: "Dispatch and sales fulfilment.", permissions: ["warehouse.view", "warehouse.dispatch", "inventory.view", "sales.view", "sales.fulfill"] },
  receiving_staff: { label: "Receiving Staff", description: "Warehouse, inventory and procurement receiving.", permissions: ["warehouse.view", "warehouse.receive", "inventory.view", "inventory.receive", "procurement.view", "procurement.receive"] },
  inventory_manager: { label: "Inventory Manager", description: "Inventory management, receiving and transfers.", permissions: ["inventory.view", "inventory.manage", "inventory.receive", "inventory.transfer", "procurement.view", "procurement.receive", "reports.view"] },
  viewer: { label: "Viewer", description: "Read-only inventory, procurement and report access.", permissions: ["inventory.view", "procurement.view", "reports.view"] },
};

function child(
  module: DemoModuleKey,
  key: string,
  label: string,
  dataSection: DemoDataKey,
  viewPermissions: string[],
  description: string,
): DemoSubmodule {
  return { key, label, href: `/dashboard/${module}/${key}`, dataSection, viewPermissions, description };
}

/**
 * Test-workspace navigation mirrors the current OVA CompanyModuleCatalog.
 * Routes are all read-only and only display synthetic sample records.
 */
export const DEMO_MODULES: DemoModule[] = [
  {
    key: "company", label: "Company Administration", href: "/dashboard/company",
    description: "Users, role structure and audit activity.",
    submodules: [
      child("company", "users", "Users & memberships", "company", ["users.manage", "roles.manage"], "Synthetic membership and role summaries."),
      child("company", "audit", "Audit history", "company", ["users.manage", "roles.manage", "audit.view"], "Sample company activity and audit-style events."),
    ],
  },
  {
    key: "inventory", label: "Inventory & Warehousing", href: "/dashboard/inventory",
    description: "Products, stock, warehouses and inventory controls.",
    submodules: [
      child("inventory", "products", "Products & catalogue", "inventory", ["inventory.view"], "Product catalogue, stock levels and movements."),
      child("inventory", "warehouses", "Warehouses", "warehouses", ["warehouse.view"], "Warehouse locations and branch coverage."),
      child("inventory", "movements", "Stock movements", "inventory", ["inventory.view"], "Stock movement history."),
      child("inventory", "counts", "Stock counts & adjustments", "inventory", ["inventory.view"], "Stock-count status and adjustment history."),
      child("inventory", "replenishment", "Replenishment", "inventory", ["inventory.view"], "Reorder levels and replenishment overview."),
      child("inventory", "bins", "Warehouse bins & quarantine", "warehouses", ["warehouse.view"], "Bin structure and stock quarantine overview."),
      child("inventory", "transfers", "Transfer reconciliation", "inventory", ["inventory.view"], "Inter-warehouse transfer status."),
    ],
  },
  {
    key: "procurement", label: "Procurement & Suppliers", href: "/dashboard/procurement",
    description: "Suppliers, purchasing, receiving and supplier invoice control.",
    submodules: [
      child("procurement", "suppliers", "Suppliers", "suppliers", ["procurement.view"], "Synthetic supplier directory and linked bill summary."),
      child("procurement", "orders", "Purchase orders", "procurement", ["procurement.view"], "Purchase-order status and supplier commitments."),
      child("procurement", "matching", "Supplier invoice matching", "procurement", ["procurement.view"], "Supplier invoice and order matching overview."),
      child("procurement", "imports", "Import assessments", "procurement", ["procurement.view"], "Import-assessment work queue."),
      child("procurement", "returns", "Supplier stock returns", "procurement", ["procurement.view"], "Supplier return status and quantities."),
    ],
  },
  {
    key: "finance", label: "Finance & Accounting", href: "/dashboard/finance",
    description: "General ledger, AP/AR, banking, reconciliation and PNG tax.",
    submodules: [
      child("finance", "overview", "Finance overview", "finance", ["finance.view"], "Accounts receivable and payable summaries."),
      child("finance", "payments", "Supplier payments", "finance", ["finance.view"], "Supplier payment status."),
      child("finance", "receipts", "Customer receipts", "finance", ["finance.view"], "Customer receipt and settlement summaries."),
      child("finance", "statements", "Customer statements & reminders", "customers", ["finance.view"], "Customer ledger references and statements."),
      child("finance", "credit-notes", "Credit, debit notes & refunds", "finance", ["finance.view"], "Customer adjustments and refund summaries."),
      child("finance", "supplier-credit-notes", "Supplier credit notes", "finance", ["finance.view"], "Supplier credit adjustment status."),
      child("finance", "banking", "Banking & reconciliation", "finance", ["finance.view"], "Bank and EFTPOS reconciliation snapshots."),
      child("finance", "fx", "Foreign exchange rates", "finance", ["finance.view"], "Approved and pending FX rate snapshots."),
      child("finance", "gst-summary", "GST summary", "finance", ["finance.view"], "PNG GST summary."),
      child("finance", "gst-returns", "GST returns", "finance", ["finance.view"], "GST return status and schedules."),
      child("finance", "gst-withholding", "GST withholding certificates", "finance", ["finance.view"], "Customer withholding certificate summaries."),
      child("finance", "section-65a", "Section 65A withholding", "finance", ["finance.view"], "Withholding notices and remittance summaries."),
    ],
  },
  {
    key: "sales", label: "Sales & Point of Sale", href: "/dashboard/sales",
    description: "Sales orders, customer pricing, POS, returns and deliveries.",
    submodules: [
      child("sales", "orders", "Sales orders", "sales", ["sales.view"], "Sales-order register and invoice overview."),
      child("sales", "pricing", "Customer price lists", "sales", ["sales.view"], "Customer pricing structures (read only)."),
      child("sales", "pos", "Point of Sale", "sales", ["sales.view"], "POS activity overview."),
      child("sales", "returns", "Customer sales returns", "sales", ["sales.view"], "Customer returns status."),
      child("sales", "delivery", "Delivery runs", "sales", ["sales.view"], "Delivery execution status."),
    ],
  },
  {
    key: "hr", label: "Human Resources", href: "/dashboard/hr",
    description: "Employee records, attendance and leave.",
    submodules: [
      child("hr", "people", "Employee records", "hr", ["hr.view"], "Synthetic employee directory."),
      child("hr", "leave", "Leave management", "hr", ["hr.view"], "Leave workflow overview; no requests can be submitted."),
      child("hr", "attendance", "Attendance", "hr", ["hr.view"], "Attendance overview."),
    ],
  },
  {
    key: "payroll", label: "Payroll", href: "/dashboard/payroll",
    description: "Payroll runs, approvals and payslip status.",
    submodules: [
      child("payroll", "runs", "Payroll runs", "payroll", ["payroll.view"], "Synthetic payroll-period summaries."),
      child("payroll", "payslips", "Payslips", "payroll", ["payroll.view"], "Payslip status overview; no downloads or changes."),
    ],
  },
  {
    key: "reports", label: "Reporting & Analytics", href: "/dashboard/reports",
    description: "Management and operational reporting.",
    submodules: [
      child("reports", "overview", "Reports", "reports", ["reports.view"], "Synthetic operational reporting."),
    ],
  },
  {
    key: "integrations", label: "Integrations", href: "/dashboard/integrations",
    description: "EFTPOS provider and external system connection overview.",
    submodules: [
      child("integrations", "eftpos", "EFTPOS provider connections", "integrations", ["company.settings.manage"], "Read-only view of sample provider connection metadata."),
    ],
  },
];

export function hasDemoPermission(roleCode: string, permission: string): boolean {
  const permissions = DEMO_ROLE_PROFILES[roleCode]?.permissions ?? [];
  return permissions.includes("*") || permissions.includes(permission);
}

export function getDemoModuleAccess(roleCode: string): DemoModuleKey[] {
  return DEMO_MODULES
    .filter((module) => module.submodules.some((submodule) => submodule.viewPermissions.every((permission) => hasDemoPermission(roleCode, permission))))
    .map((module) => module.key);
}

export function getDemoSubmoduleAccess(roleCode: string): string[] {
  return DEMO_MODULES.flatMap((module) => module.submodules
    .filter((submodule) => submodule.viewPermissions.every((permission) => hasDemoPermission(roleCode, permission)))
    .map((submodule) => `${module.key}/${submodule.key}`));
}

export function getDemoNavigation(roleCode: string): Array<DemoModule & { visibleSubmodules: DemoSubmodule[] }> {
  return DEMO_MODULES.map((module) => ({
    ...module,
    visibleSubmodules: module.submodules.filter((submodule) =>
      submodule.viewPermissions.every((permission) => hasDemoPermission(roleCode, permission)),
    ),
  })).filter((module) => module.visibleSubmodules.length > 0);
}

export function getDemoRoleLabel(roleCode: string): string {
  return DEMO_ROLE_PROFILES[roleCode]?.label ?? (roleCode.replace(/^custom_/, "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()) || "Demo user");
}

/** The home-page executive summary is intentionally limited to owner/admin roles. */
export function canViewSensitiveDemoData(roleCode: string): boolean {
  return roleCode === "owner" || roleCode === "admin";
}

export function canViewDemoSectionSensitiveData(roleCode: string, section: DemoDataKey): boolean {
  if (canViewSensitiveDemoData(roleCode)) return true;
  switch (section) {
    case "finance":
    case "customers":
      return hasDemoPermission(roleCode, "finance.view");
    case "people":
    case "hr":
      return hasDemoPermission(roleCode, "hr.view");
    case "payroll":
      return hasDemoPermission(roleCode, "payroll.view");
    case "inventory":
    case "warehouses":
      return hasDemoPermission(roleCode, "finance.view") || hasDemoPermission(roleCode, "inventory.manage");
    case "procurement":
    case "suppliers":
      return hasDemoPermission(roleCode, "finance.view") || hasDemoPermission(roleCode, "procurement.invoice.match");
    case "sales":
      return hasDemoPermission(roleCode, "finance.view") || hasDemoPermission(roleCode, "sales.view");
    case "reports":
      return hasDemoPermission(roleCode, "finance.view");
    default:
      return false;
  }
}

export function isDemoModuleKey(value: string): value is DemoModuleKey {
  return DEMO_MODULES.some((module) => module.key === value);
}

export function getDemoModule(key: string): DemoModule | undefined {
  return DEMO_MODULES.find((module) => module.key === key);
}

export function getDemoSubmodule(moduleKey: string, submoduleKey: string): DemoSubmodule | undefined {
  return getDemoModule(moduleKey)?.submodules.find((submodule) => submodule.key === submoduleKey);
}

export function getDemoModuleLabel(key: DemoModuleKey): string {
  return getDemoModule(key)?.label ?? "Workspace";
}
