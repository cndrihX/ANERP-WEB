export type DemoModuleKey =
  | "company" | "inventory" | "procurement" | "finance" | "sales" | "merchandising"
  | "hr" | "payroll" | "reports" | "integrations" | "audit" | "approvals" | "notifications";

export type DemoDataKey =
  | DemoModuleKey | "people" | "customers" | "suppliers" | "warehouses";

export type DemoSubmodule = {
  key: string;
  label: string;
  href: string;
  dataSection: DemoDataKey;
  viewPermissions: string[];
  description: string;
  /** Finance journals, bills and invoices are panels in the shared Finance workspace. */
  workspace?: boolean;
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
  evaluation_admin: { label: "Test Company Administrator", description: "Company-wide visibility for evaluation oversight. This account is deliberately read-only.", permissions: ALL },
  owner: { label: "Company Owner", description: "Full company authority.", permissions: ALL },
  admin: { label: "Company Administrator", description: "Company-wide administration.", permissions: ALL },
  company_admin: { label: "Scoped Company Administrator", description: "Company accounts, roles, configured system operations and assigned company-wide controls.", permissions: ["users.manage", "roles.manage", "company.settings.manage", "approval.policies.manage", "system.backup.run", "system.database.restore", "system.database.repair", "system.cache.clear", "system.network.diagnostics", "system.network.configure", "system.license.revalidate", "system.logs.view", "system.scheduler.view", "system.users.delete", "audit.view.system", "audit.view.users"] },
  it_manager: { label: "IT Manager", description: "Company users, roles, settings, network diagnostics, host configuration, logs, scheduler and system/user audit.", permissions: ["company.settings.manage", "users.manage", "system.license.revalidate", "system.network.configure", "system.network.diagnostics", "system.logs.view", "system.scheduler.view", "audit.view", "audit.view.system", "audit.view.users", "reports.view", "reports.export"] },
  it_hod: { label: "IT HOD", description: "IT leadership with company user, appliance, network and system-audit oversight.", permissions: ["company.settings.manage", "users.manage", "system.license.revalidate", "system.network.configure", "system.network.diagnostics", "system.logs.view", "system.scheduler.view", "audit.view.system", "audit.view.users", "reports.view"] },
  it_staff: { label: "IT Staff", description: "Read-only IT operations visibility for logs, scheduler status and system audit.", permissions: ["system.logs.view", "system.scheduler.view", "audit.view.system"] },
  audit_hod: { label: "Audit HOD", description: "Read-only access to all departmental audit investigations.", permissions: ["audit.view.finance", "audit.view.hr", "audit.view.payroll", "audit.view.sales", "audit.view.inventory", "audit.view.procurement", "audit.view.merchandising", "audit.view.users", "audit.view.system", "audit.view.reports", "reports.view"] },
  audit_manager: { label: "Audit Manager", description: "Read-only access to assigned finance, HR, payroll, inventory, procurement and sales audit scopes.", permissions: ["audit.view.finance", "audit.view.hr", "audit.view.payroll", "audit.view.inventory", "audit.view.procurement", "audit.view.sales", "audit.view.merchandising", "reports.view"] },
  audit_staff: { label: "Audit Staff", description: "Read-only access to inventory, sales and user audit scopes only.", permissions: ["audit.view.inventory", "audit.view.sales", "audit.view.users"] },
  finance_hod: { label: "Finance HOD", description: "Finance operations, posting, reconciliation and authorised approvals.", permissions: ["approval.inbox", "approval.manage.finance", "finance.view", "finance.create", "finance.post", "finance.reconcile", "finance.fx.manage", "finance.fx.approve", "procurement.view", "procurement.invoice.match", "procurement.invoice.approve", "reports.view", "reports.export"] },
  finance_manager_gl: { label: "Finance Manager - General Ledger", description: "Finance creation, reconciliation and reporting without final posting approval.", permissions: ["finance.view", "finance.create", "finance.reconcile", "reports.view", "reports.export"] },
  finance_manager_ap: { label: "Finance Manager - Accounts Payable", description: "AP operations and supplier invoice matching.", permissions: ["finance.view", "finance.create", "procurement.view", "procurement.invoice.match", "reports.view"] },
  finance_ar_staff: { label: "Finance AR Staff", description: "Accounts receivable customer invoices, receipts, statements and credit adjustments.", permissions: ["finance.invoices.view", "finance.receipts.view", "finance.statements.view", "finance.credit-notes.view", "sales.view"] },
  finance_ap_staff: { label: "Finance AP Staff", description: "Accounts payable supplier bills, payments, supplier credits and invoice matching.", permissions: ["finance.bills.view", "finance.payments.view", "finance.supplier-credit-notes.view", "procurement.view", "procurement.invoice.match"] },
  finance_gl_staff: { label: "Finance GL Staff", description: "General ledger journal, banking and reconciliation visibility.", permissions: ["finance.journals.view", "finance.banking.view", "finance.fx.view", "reports.view"] },
  finance_manager_ar: { label: "Finance Manager - Accounts Receivable", description: "AR and sales visibility with finance creation.", permissions: ["finance.view", "finance.create", "sales.view", "reports.view"] },
  finance_manager: { label: "Finance Manager", description: "Legacy non-approving finance profile.", permissions: ["finance.view", "finance.create", "finance.reconcile", "procurement.view", "procurement.invoice.match", "reports.view", "reports.export"] },
  cost_controller: { label: "Cost Controller", description: "Cross-functional cost visibility and reporting.", permissions: ["finance.view", "inventory.view", "procurement.view", "sales.view", "reports.view", "reports.export"] },
  accountant: { label: "Accountant", description: "Finance preparation and supplier invoice matching.", permissions: ["finance.view", "finance.create", "procurement.view", "procurement.invoice.match", "reports.view", "reports.export"] },
  hr_hod: { label: "HR HOD", description: "HR administration and leave approvals.", permissions: ["approval.inbox", "approval.manage.hr", "hr.view", "hr.manage", "hr.leave.approve", "reports.view", "reports.export"] },
  payroll_hod: { label: "Payroll HOD", description: "Payroll leadership, preparation and payroll approvals.", permissions: ["approval.inbox", "approval.manage.payroll", "crud.payroll.runs.update", "hr.view", "payroll.view", "payroll.create", "payroll.approve", "reports.view", "reports.export"] },
  hr_payroll_hod: { label: "HR & Payroll HOD", description: "Combined HR and payroll leadership compatibility profile.", permissions: ["approval.inbox", "approval.manage.hr", "approval.manage.payroll", "crud.payroll.runs.update", "hr.view", "hr.manage", "hr.leave.approve", "payroll.view", "payroll.create", "payroll.approve", "reports.view", "reports.export"] },
  hr_manager: { label: "HR Manager", description: "Employee administration, employee table customisation requests and leave operations without leave approval.", permissions: ["hr.view", "hr.manage", "hr.leave.submit", "reports.view"] },
  hr_staff: { label: "HR Staff", description: "Employee-record read access and attachment upload in the OVA; the Web demo remains read-only.", permissions: ["hr.people.view"] },
  payroll_manager: { label: "Payroll Manager", description: "Payroll preparation without final approval.", permissions: ["hr.view", "payroll.view", "payroll.create", "reports.view"] },
  payroll_staff: { label: "Payroll Staff", description: "Payroll viewing and preparation.", permissions: ["payroll.view", "payroll.create"] },
  payroll_finance_liaison: { label: "Payroll Staff · Finance read-only panels", description: "A Payroll department staff account with separately granted read-only Finance workspace access to overview, supplier payments, customer receipts and statements. The employee remains assigned to Payroll; this is not a combined department role.", permissions: ["payroll.view", "payroll.create", "finance.overview.view", "finance.payments.view", "finance.receipts.view", "finance.statements.view", "reports.view"] },
  employee: { label: "Employee", description: "Employee leave submission only in the live OVA.", permissions: ["hr.leave.submit"] },
  employee_self_service: { label: "Employee Self-Service (test custom role)", description: "Test-company employee access to the leave request page and submission workflow only.", permissions: ["hr.leave.view", "hr.leave.submit"] },
  procurement_hod: { label: "Procurement HOD", description: "Purchasing, receiving, PO and invoice approvals.", permissions: ["approval.inbox", "approval.manage.procurement", "procurement.view", "procurement.create", "procurement.submit", "procurement.receive", "procurement.approve", "procurement.invoice.match", "procurement.invoice.approve", "inventory.view", "reports.view"] },
  procurement_manager: { label: "Procurement Manager", description: "Purchasing, submission, receiving and invoice matching.", permissions: ["procurement.view", "procurement.create", "procurement.submit", "procurement.receive", "procurement.invoice.match", "inventory.view", "reports.view"] },
  procurement_approver: { label: "Procurement Approver", description: "Approval authority separated from purchase-order creation.", permissions: ["procurement.view", "procurement.approve", "procurement.invoice.approve", "reports.view"] },
  purchasing_staff: { label: "Purchasing Staff", description: "Purchase-order creation and submission.", permissions: ["procurement.view", "procurement.create", "procurement.submit", "inventory.barcode.manage"] },
  merchandising_hod: { label: "Merchandising HOD", description: "Merchandising management and approval permissions.", permissions: ["approval.inbox", "approval.manage.merchandising", "merchandising.view", "merchandising.create", "merchandising.manage", "merchandising.approve", "inventory.view", "inventory.barcode.manage", "reports.view"] },
  merchandising_manager: { label: "Merchandising Manager", description: "Merchandising management.", permissions: ["merchandising.view", "merchandising.create", "merchandising.manage", "inventory.view", "inventory.barcode.manage", "reports.view"] },
  merchandising_staff: { label: "Merchandising Staff", description: "Merchandising viewing and entry.", permissions: ["merchandising.view", "merchandising.create", "inventory.barcode.manage"] },
  retail_hod: { label: "Retail HOD", description: "Retail leadership, store performance, sales, stock oversight and reporting.", permissions: ["sales.view", "sales.create", "sales.approve", "sales.pricing.manage", "sales.pos.view", "inventory.view", "inventory.manage", "merchandising.view", "merchandising.manage", "reports.view", "reports.export"] },
  retail_manager: { label: "Retail Manager", description: "Store operations, pricing oversight, promotions and stock coordination.", permissions: ["sales.view", "sales.create", "sales.fulfill", "sales.pricing.manage", "sales.pos.view", "inventory.view", "inventory.manage", "merchandising.view", "merchandising.manage", "reports.view"] },
  retail_assistant_manager: { label: "Retail Assistant Manager", description: "Daily store operations, shift supervision and stock checks.", permissions: ["sales.view", "sales.create", "sales.fulfill", "sales.pos.view", "inventory.view", "inventory.manage", "merchandising.view", "reports.view"] },
  retail_supervisor: { label: "Retail Supervisor", description: "Store-floor supervision, till oversight and replenishment coordination.", permissions: ["sales.view", "sales.create", "sales.fulfill", "sales.pos.view", "inventory.view", "inventory.manage", "merchandising.view"] },
  retail_staff: { label: "Retail Staff", description: "Customer assistance, product enquiries, shelf replenishment and price checks.", permissions: ["sales.view", "sales.create", "sales.pos.view", "inventory.view"] },
  retail_merchandising_staff: { label: "Retail Merchandising Staff", description: "Product displays, planograms and campaign execution.", permissions: ["merchandising.view", "merchandising.create", "inventory.view"] },
  retail_stock_controller: { label: "Retail Stock Controller", description: "Store stock movements, discrepancies, replenishment and stocktake support.", permissions: ["inventory.view", "inventory.manage", "inventory.barcode.manage", "inventory.receive", "inventory.transfer", "sales.view", "reports.view"] },
  retail_returns_officer: { label: "Retail Returns Officer", description: "Customer return and exchange intake; refunds remain subject to separate approval.", permissions: ["sales.view", "sales.create", "sales.pos.view"] },
  pos_manager: { label: "POS Manager", description: "POS terminal administration, cashier permissions, till oversight and reconciliation.", permissions: ["sales.view", "sales.create", "sales.pos.view", "sales.approve", "sales.pricing.manage", "reports.view", "reports.export"] },
  pos_supervisor: { label: "POS Supervisor", description: "Cashier supervision, till checks, shift closing and exception escalation.", permissions: ["sales.view", "sales.create", "sales.pos.view", "reports.view"] },
  pos_senior_cashier: { label: "Senior Cashier", description: "POS sales and cashier operations; exceptional refunds and voids require authorisation.", permissions: ["sales.view", "sales.create", "sales.pos.view"] },
  pos_cashier: { label: "POS Cashier", description: "Sales transactions and assigned till operations only.", permissions: ["sales.view", "sales.create", "sales.pos.view"] },
  pos_auditor: { label: "POS Auditor · read only", description: "Read-only POS transaction, void, refund and reconciliation investigation.", permissions: ["audit.view.sales", "reports.view"] },
  sales_rsm: { label: "Sales Regional Manager", description: "Sales approvals and reporting.", permissions: ["approval.inbox", "approval.manage.sales", "sales.view", "sales.approve", "reports.view", "reports.export"] },
  sales_manager: { label: "Sales Manager", description: "Sales creation, pricing and fulfilment.", permissions: ["sales.view", "sales.create", "sales.fulfill", "sales.pricing.manage", "inventory.view", "reports.view"] },
  sales_staff: { label: "Sales Staff", description: "Sales viewing, entry and fulfilment.", permissions: ["sales.view", "sales.create", "sales.fulfill"] },
  sales_finance_liaison: { label: "Sales Staff · Finance read-only panels", description: "A Sales department staff account with separately granted read-only Finance workspace access to overview, customer invoices, receipts and statements. The employee remains assigned to Sales; this is not a combined department role.", permissions: ["sales.view", "sales.create", "sales.fulfill", "finance.overview.view", "finance.invoices.view", "finance.receipts.view", "finance.statements.view", "reports.view"] },
  sales_cashier: { label: "Sales Cashier", description: "Point-of-sale operations.", permissions: ["sales.view", "sales.create", "sales.fulfill"] },
  sales_approver: { label: "Sales Approver", description: "Sales approval authority.", permissions: ["approval.inbox", "approval.manage.sales", "sales.view", "sales.approve", "reports.view"] },
  warehouse_hod: { label: "Warehouse HOD", description: "Warehouse, inventory, receiving, dispatch and protected stock approval.", permissions: ["approval.inbox", "approval.manage.inventory", "warehouse.view", "warehouse.manage", "warehouse.receive", "warehouse.dispatch", "inventory.view", "inventory.manage", "inventory.barcode.manage", "inventory.receive", "inventory.transfer", "inventory.adjust.approve", "procurement.view", "procurement.receive", "sales.view", "sales.fulfill", "reports.view"] },
  warehouse_manager: { label: "Warehouse Manager", description: "Warehouse and inventory operations without protected adjustment approval.", permissions: ["warehouse.view", "warehouse.manage", "warehouse.receive", "warehouse.dispatch", "inventory.view", "inventory.manage", "inventory.barcode.manage", "inventory.receive", "inventory.transfer", "procurement.view", "procurement.receive", "sales.view", "sales.fulfill", "reports.view"] },
  warehouse_staff: { label: "Warehouse Staff", description: "Warehouse and inventory visibility.", permissions: ["warehouse.view", "inventory.view"] },
  marketing_hod: { label: "Marketing HOD", description: "Marketing leadership and campaign approval role; marketing workspace permissions are reserved for the Marketing module.", permissions: ["marketing.view", "marketing.create", "marketing.manage", "marketing.approve", "reports.view"] },
  marketing_manager: { label: "Marketing Manager", description: "Marketing campaign planning and management role.", permissions: ["marketing.view", "marketing.create", "marketing.manage", "reports.view"] },
  marketing_staff: { label: "Marketing Staff", description: "Marketing campaign and content entry role.", permissions: ["marketing.view", "marketing.create"] },
  dispatch_staff: { label: "Dispatch Staff", description: "Dispatch and sales fulfilment.", permissions: ["warehouse.view", "warehouse.dispatch", "inventory.view", "sales.view", "sales.fulfill"] },
  receiving_staff: { label: "Receiving Staff", description: "Warehouse, inventory and procurement receiving.", permissions: ["warehouse.view", "warehouse.receive", "inventory.view", "inventory.receive", "procurement.view", "procurement.receive"] },
  inventory_manager: { label: "Inventory Manager", description: "Inventory management, receiving, transfers and stock adjustment approvals.", permissions: ["inventory.view", "inventory.manage", "inventory.barcode.manage", "inventory.adjust.approve", "inventory.receive", "inventory.transfer", "procurement.view", "procurement.receive", "reports.view"] },
  former_employee: { label: "Former Employee (Restored / Restricted)", description: "Quarantined account-restoration profile. No ERP module access until a Company Administrator assigns a new role.", permissions: [] },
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
      child("company", "users", "Users & memberships", "company", ["crud.company.users.read"], "Synthetic membership summaries."),
      child("company", "roles", "Roles & CRUD permissions", "company", ["crud.company.roles.read"], "Read-only role profiles and per-submodule Read/Create/Update/Delete defaults."),
      child("company", "approval-policies", "Approval workflows", "company", ["crud.company.approval-policies.read"], "Read-only approval requirements, approver roles and direct-action defaults."),
      child("company", "system-settings", "System & appliance settings", "company", ["crud.company.system-settings.read"], "Read-only reference for local SMTP, network, time, backup and licence settings."),
      child("company", "system-operations", "System operations", "company", ["system.logs.view"], "Read-only reference for backup, restore, repair, cache, ping, scheduler, logs and licence operations."),
      child("company", "audit", "Company Admin audit", "company", ["users.manage", "roles.manage", "audit.view"], "Synthetic company-wide administrative activity history."),
    ],
  },
  {
    key: "audit", label: "Audit & Investigations", href: "/dashboard/audit",
    description: "Scoped, read-only investigations by department.",
    submodules: [
      child("audit", "finance", "Finance audit", "audit", ["audit.view.finance"], "Journal, payment and financial workflow events."),
      child("audit", "hr", "Human Resources audit", "audit", ["audit.view.hr"], "Employee, leave and personnel administration events."),
      child("audit", "payroll", "Payroll audit", "audit", ["audit.view.payroll"], "Payroll preparation and approval events."),
      child("audit", "sales", "Sales & POS audit", "audit", ["audit.view.sales"], "Sales order, dispatch and return events."),
      child("audit", "inventory", "Inventory & warehouse audit", "audit", ["audit.view.inventory"], "Stock movement, adjustment and transfer events."),
      child("audit", "procurement", "Procurement audit", "audit", ["audit.view.procurement"], "Purchase, receiving and supplier invoice events."),
      child("audit", "merchandising", "Merchandising audit", "audit", ["audit.view.merchandising"], "Campaign planning, approval and activation events."),
      child("audit", "users", "User & membership audit", "audit", ["audit.view.users"], "Company membership, role and account lifecycle events."),
      child("audit", "system", "System & security audit", "audit", ["audit.view.system"], "Company settings, network and system operations events."),
      child("audit", "reports", "Reporting & export audit", "audit", ["audit.view.reports"], "Sensitive report access and export events."),
    ],
  },
  {
    key: "notifications", label: "Notifications", href: "/dashboard/notifications",
    description: "Your own notification inbox in the company workspace.",
    submodules: [
      child("notifications", "inbox", "Notification inbox", "notifications", [], "Synthetic per-user approval and system notifications; no delivery is triggered."),
    ],
  },
  {
    key: "approvals", label: "Approvals", href: "/dashboard/approvals",
    description: "Read-only preview of requests awaiting an authorised reviewer.",
    submodules: [
      child("approvals", "inbox", "Approval inbox", "approvals", ["approval.inbox"], "Synthetic approval requests; approval and replay are disabled in the Web demo."),
    ],
  },
  {
    key: "inventory", label: "Inventory & Warehousing", href: "/dashboard/inventory",
    description: "Products, stock, warehouses and inventory controls.",
    submodules: [
      child("inventory", "products", "Products & catalogue", "inventory", ["inventory.products.view"], "Product catalogue, stock levels and movements."),
      child("inventory", "warehouses", "Warehouses", "warehouses", ["inventory.warehouses.view"], "Warehouse locations and branch coverage."),
      child("inventory", "movements", "Stock movements", "inventory", ["inventory.movements.view"], "Stock movement history."),
      child("inventory", "counts", "Stock counts & adjustments", "inventory", ["inventory.counts.view"], "Stock-count status and adjustment history."),
      child("inventory", "replenishment", "Replenishment", "inventory", ["inventory.replenishment.view"], "Reorder levels and replenishment overview."),
      child("inventory", "bins", "Warehouse bins & quarantine", "warehouses", ["inventory.bins.view"], "Bin structure and stock quarantine overview."),
      child("inventory", "transfers", "Transfer reconciliation", "inventory", ["inventory.transfers.view"], "Inter-warehouse transfer status."),
    ],
  },
  {
    key: "procurement", label: "Procurement & Suppliers", href: "/dashboard/procurement",
    description: "Suppliers, purchasing, receiving and supplier invoice control.",
    submodules: [
      child("procurement", "suppliers", "Suppliers", "suppliers", ["procurement.suppliers.view"], "Synthetic supplier directory and linked bill summary."),
      child("procurement", "orders", "Purchase orders", "procurement", ["procurement.orders.view"], "Purchase-order status and supplier commitments."),
      child("procurement", "matching", "Supplier invoice matching", "procurement", ["procurement.matching.view"], "Supplier invoice and order matching overview."),
      child("procurement", "imports", "Import assessments", "procurement", ["procurement.imports.view"], "Import-assessment work queue."),
      child("procurement", "returns", "Supplier stock returns", "procurement", ["procurement.returns.view"], "Supplier return status and quantities."),
    ],
  },
  {
    key: "finance", label: "Finance & Accounting", href: "/dashboard/finance",
    description: "General ledger, AP/AR, banking, reconciliation and PNG tax.",
    submodules: [
      child("finance", "overview", "Finance overview", "finance", ["finance.overview.view"], "Finance workspace overview and shared ledger panels."),
      { key: "journals", label: "General ledger journals", href: "/dashboard/finance", dataSection: "finance", viewPermissions: ["finance.journals.view"], description: "General ledger journals are panels in the shared OVA Finance workspace.", workspace: true },
      { key: "bills", label: "Supplier bills", href: "/dashboard/finance", dataSection: "finance", viewPermissions: ["finance.bills.view"], description: "Supplier bills are panels in the shared OVA Finance workspace.", workspace: true },
      { key: "invoices", label: "Customer invoices", href: "/dashboard/finance", dataSection: "finance", viewPermissions: ["finance.invoices.view"], description: "Customer invoices are panels in the shared OVA Finance workspace.", workspace: true },
      child("finance", "payments", "Supplier payments", "finance", ["finance.payments.view"], "Supplier payment status."),
      child("finance", "receipts", "Customer receipts", "finance", ["finance.receipts.view"], "Customer receipt and settlement summaries."),
      child("finance", "statements", "Customer statements & reminders", "finance", ["finance.statements.view"], "Customer ledger references and statements."),
      child("finance", "credit-notes", "Credit, debit notes & refunds", "finance", ["finance.credit-notes.view"], "Customer adjustments and refund summaries."),
      child("finance", "supplier-credit-notes", "Supplier credit notes", "finance", ["finance.supplier-credit-notes.view"], "Supplier credit adjustment status."),
      child("finance", "banking", "Banking & reconciliation", "finance", ["finance.banking.view"], "Bank and EFTPOS reconciliation snapshots."),
      child("finance", "fx", "Foreign exchange rates", "finance", ["finance.fx.view"], "Approved and pending FX rate snapshots."),
      child("finance", "gst-summary", "GST summary", "finance", ["finance.gst-summary.view"], "PNG GST summary."),
      child("finance", "gst-returns", "GST returns", "finance", ["finance.gst-returns.view"], "GST return status and schedules."),
      child("finance", "gst-withholding", "GST withholding certificates", "finance", ["finance.gst-withholding.view"], "Customer withholding certificate summaries."),
      child("finance", "section-65a", "Section 65A withholding", "finance", ["finance.section-65a.view"], "Withholding notices and remittance summaries."),
    ],
  },
  {
    key: "merchandising", label: "Merchandising", href: "/dashboard/merchandising",
    description: "Product assortment, promotional campaigns, display placement and approval workflow.",
    submodules: [
      child("merchandising", "campaigns", "Campaigns & assortment plans", "merchandising", ["merchandising.view"], "Synthetic product assortments, promotion calendars and authorised campaign approvals."),
    ],
  },
  {
    key: "sales", label: "Sales & Point of Sale", href: "/dashboard/sales",
    description: "Sales orders, customer pricing, POS, returns and deliveries.",
    submodules: [
      child("sales", "orders", "Sales orders", "sales", ["sales.orders.view"], "Sales-order register and invoice overview."),
      child("sales", "pricing", "Customer price lists", "sales", ["sales.pricing.view"], "Customer pricing structures (read only)."),
      child("sales", "pos", "Point of Sale", "sales", ["sales.pos.view"], "POS activity overview."),
      child("sales", "returns", "Customer sales returns", "sales", ["sales.returns.view"], "Customer returns status."),
      child("sales", "delivery", "Delivery runs", "sales", ["sales.delivery.view"], "Delivery execution status."),
    ],
  },
  {
    key: "hr", label: "Human Resources", href: "/dashboard/hr",
    description: "Employee records, attendance and leave.",
    submodules: [
      child("hr", "people", "Employee records", "hr", ["hr.people.view"], "Synthetic employee directory."),
      child("hr", "leave", "Leave management", "hr", ["hr.leave.view"], "Employee leave requests and synthetic approval workflow examples."),
      child("hr", "attendance", "Attendance", "hr", ["hr.attendance.view"], "Attendance overview."),
    ],
  },
  {
    key: "payroll", label: "Payroll", href: "/dashboard/payroll",
    description: "Payroll runs, approvals and payslip status.",
    submodules: [
      child("payroll", "runs", "Payroll runs", "payroll", ["payroll.runs.view"], "Synthetic payroll-period summaries."),
      child("payroll", "payslips", "Payslips", "payroll", ["payroll.payslips.view"], "Payslip status overview; no downloads or changes."),
    ],
  },
  {
    key: "reports", label: "Reporting & Analytics", href: "/dashboard/reports",
    description: "Management and operational reporting.",
    submodules: [
      child("reports", "overview", "Reports", "reports", ["reports.overview.view"], "Synthetic operational reporting."),
    ],
  },
  {
    key: "integrations", label: "Integrations", href: "/dashboard/integrations",
    description: "EFTPOS provider and external system connection overview.",
    submodules: [
      child("integrations", "eftpos", "EFTPOS provider connections", "integrations", ["integrations.eftpos.view"], "Read-only view of sample provider connection metadata."),
    ],
  },
];

const OVA_LEGACY_VIEW_ALIASES: Record<string, readonly string[]> = {
  "crud.company.users.read": ["users.manage"],
  "crud.company.roles.read": ["roles.manage"],
  "crud.company.system-settings.read": ["company.settings.manage"],
  "crud.company.approval-policies.read": ["approval.policies.manage"],
  "crud.merchandising.campaigns.read": ["merchandising.view"],
  "inventory.products.view": ["inventory.view"],
  "inventory.warehouses.view": ["warehouse.view", "inventory.view"],
  "inventory.movements.view": ["inventory.view"],
  "inventory.counts.view": ["inventory.view"],
  "inventory.replenishment.view": ["inventory.view"],
  "inventory.bins.view": ["warehouse.view", "inventory.view"],
  "inventory.transfers.view": ["inventory.view"],
  "procurement.suppliers.view": ["procurement.view"],
  "procurement.orders.view": ["procurement.view"],
  "procurement.matching.view": ["procurement.view"],
  "procurement.imports.view": ["procurement.view"],
  "procurement.returns.view": ["procurement.view"],
  "finance.overview.view": ["finance.view"],
  "finance.journals.view": ["finance.view"],
  "finance.bills.view": ["finance.view"],
  "finance.invoices.view": ["finance.view"],
  "finance.payments.view": ["finance.view"],
  "finance.receipts.view": ["finance.view"],
  "finance.statements.view": ["finance.view"],
  "finance.credit-notes.view": ["finance.view"],
  "finance.supplier-credit-notes.view": ["finance.view"],
  "finance.banking.view": ["finance.view"],
  "finance.fx.view": ["finance.view"],
  "finance.gst-summary.view": ["finance.view"],
  "finance.gst-returns.view": ["finance.view"],
  "finance.gst-withholding.view": ["finance.view"],
  "finance.section-65a.view": ["finance.view"],
  "sales.orders.view": ["sales.view"],
  "sales.pricing.view": ["sales.view"],
  "sales.pos.view": ["sales.view"],
  "sales.returns.view": ["sales.view"],
  "sales.delivery.view": ["sales.view"],
  "hr.people.view": ["hr.view"],
  "hr.leave.view": ["hr.view", "hr.leave.submit"],
  "hr.attendance.view": ["hr.view"],
  "payroll.runs.view": ["payroll.view"],
  "payroll.payslips.view": ["payroll.view"],
  "reports.overview.view": ["reports.view"],
  "integrations.eftpos.view": ["company.settings.manage"],
};

/** Resolve the same legacy view aliases used by CompanyModuleCatalog. */
export function hasDemoPermission(roleCode: string, permission: string): boolean {
  const permissions = DEMO_ROLE_PROFILES[roleCode]?.permissions ?? [];
  if (permissions.includes("*") || permissions.includes(permission)) return true;
  return (OVA_LEGACY_VIEW_ALIASES[permission] ?? []).some((alias) => permissions.includes(alias));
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

/** Only the evaluation company administrator and legacy owner/admin profiles are read-only. */
export function isDemoReadOnlyRole(roleCode: string): boolean {
  return roleCode === "evaluation_admin";
}

const DEMO_ACTION_PERMISSIONS: Record<string, Record<string, string>> = {
  finance: { create: "finance.create", submit: "finance.create", approve: "approval.manage.finance", reject: "approval.manage.finance", post: "finance.post" },
  payroll: { create: "payroll.create", submit: "payroll.create", approve: "payroll.approve", reject: "payroll.approve", post: "payroll.approve" },
  sales: { create: "sales.create", submit: "sales.create", approve: "sales.approve", reject: "sales.approve", post: "sales.fulfill" },
  procurement: { create: "procurement.create", submit: "procurement.submit", approve: "procurement.approve", reject: "procurement.approve", post: "procurement.receive" },
  hr: { create: "hr.manage", submit: "hr.leave.submit", approve: "hr.leave.approve", reject: "hr.leave.approve", post: "hr.leave.approve" },
  inventory: { create: "inventory.manage", submit: "inventory.manage", approve: "inventory.adjust.approve", reject: "inventory.adjust.approve", post: "inventory.manage" },
  merchandising: { create: "merchandising.create", submit: "merchandising.create", approve: "merchandising.approve", reject: "merchandising.approve", post: "merchandising.manage", complete: "merchandising.manage" },
};

export function getDemoActionPermission(moduleKey: string, action: string, submoduleKey?: string): string | null {
  // Employee self-service creates and submits leave requests without receiving hr.manage.
  if (moduleKey === "hr" && submoduleKey === "leave" && ["create", "submit"].includes(action)) {
    return "hr.leave.submit";
  }
  return DEMO_ACTION_PERMISSIONS[moduleKey]?.[action] ?? null;
}

export function getDemoAllowedActions(roleCode: string, moduleKey: string, submoduleKey?: string): string[] {
  if (isDemoReadOnlyRole(roleCode)) return [];
  return Object.keys(DEMO_ACTION_PERMISSIONS[moduleKey] ?? {})
    .filter((action) => {
      const permission = getDemoActionPermission(moduleKey, action, submoduleKey);
      return Boolean(permission && hasDemoPermission(roleCode, permission));
    });
}

/** The home-page executive summary is intentionally limited to owner/admin roles. */
export function canViewSensitiveDemoData(roleCode: string): boolean {
  return roleCode === "evaluation_admin" || roleCode === "owner" || roleCode === "admin";
}

export function canViewDemoSectionSensitiveData(roleCode: string, section: DemoDataKey): boolean {
  if (canViewSensitiveDemoData(roleCode)) return true;
  switch (section) {
    case "finance":
    case "customers":
      return hasDemoPermission(roleCode, "finance.view");
    case "people":
    case "hr":
      return hasDemoPermission(roleCode, "hr.people.view") || hasDemoPermission(roleCode, "hr.view");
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
    case "audit":
      return ["finance", "hr", "payroll", "sales", "inventory", "procurement", "users", "system", "reports"]
        .some((scope) => hasDemoPermission(roleCode, `audit.view.${scope}`));
    case "approvals":
      return hasDemoPermission(roleCode, "approval.inbox");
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
