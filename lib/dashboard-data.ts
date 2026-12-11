import { query } from "@/lib/db";
import { canViewDemoSectionSensitiveData, canViewSensitiveDemoData, hasDemoPermission, type DemoDataKey } from "@/lib/access-control";
import { formatCurrency } from "@/lib/format";
import { OVA_DEMO_FIXTURES } from "@/lib/ova-demo-fixtures";

export type PublicOverview = {
  companyName: string;
  currency: string;
  branches: number;
  activeEmployees: number;
  activeProducts: number;
  monthRevenue: number;
  openReceivables: number;
  openPayables: number;
  inventoryValue: number;
  openPurchaseOrders: number;
  customerCount: number;
  supplierCount: number;
  warehouseCount: number;
  salesOrderCount: number;
  invoiceCount: number;
  revenueTrend: RevenuePoint[];
  branchesPreview: { name: string; province: string | null; people: number; stockValue: number }[];
  recentActivity: { id: string; title: string; detail: string | null; occurredAt: string; branch: string | null }[];
  recentInvoices: { number: string; customer: string; date: string; total: number; balance: number }[];
};

export type RevenuePoint = { month: string; amount: number };
export type ModuleColumn = { key: string; label: string; align?: string; emphasis?: boolean };
export type ModuleRow = Record<string, string | number | null>;
export type DemoModuleTable = { title: string; description: string; columns: ModuleColumn[]; rows: ModuleRow[] };
export type DemoModuleData = {
  title: string;
  description: string;
  stats: { label: string; value: string; hint?: string }[];
  tables: DemoModuleTable[];
};

function number(value: string | number | null | undefined) {
  return Number(value ?? 0);
}

function dateText(value: string | Date | null | undefined) {
  return value ? String(value).slice(0, 10) : "—";
}

function money(value: string | number | null | undefined) {
  return formatCurrency(number(value));
}

function getOvaDemoFixture(key: string, canViewSensitive: boolean): DemoModuleData | null {
  const fixture = OVA_DEMO_FIXTURES[key];
  if (!fixture) return null;
  return {
    title: fixture.title,
    description: fixture.description,
    stats: fixture.stats.filter((stat) => canViewSensitive || !stat.sensitive)
      .map(({ sensitive: _sensitive, ...stat }) => stat),
    tables: fixture.tables.map((table) => {
      const columns = table.columns.filter((item) => canViewSensitive || !item.sensitive)
        .map(({ sensitive: _sensitive, ...item }) => item);
      const keys = columns.map((item) => item.key);
      return {
        title: table.title,
        description: table.description,
        columns,
        rows: table.rows.map((row) => Object.fromEntries(keys.map((key) => [key, row[key] ?? null])) as ModuleRow),
      };
    }),
  };
}


export async function getPublicOverview(): Promise<PublicOverview> {
  const slug = process.env.DEMO_COMPANY_SLUG || "kumul-trade-demo";
  const result = await query<{
    id: string;
    company_name: string;
    currency: string;
    branches: string;
    active_employees: string;
    active_products: string;
    month_revenue: string;
    open_receivables: string;
    open_payables: string;
    inventory_value: string;
    open_purchase_orders: string;
    customer_count: string;
    supplier_count: string;
    warehouse_count: string;
    sales_order_count: string;
    invoice_count: string;
  }>(
    `SELECT c.id::text, c.name AS company_name, c.currency,
       (SELECT COUNT(*) FROM branches b WHERE b.company_id=c.id AND b.is_active) AS branches,
       (SELECT COUNT(*) FROM employees e WHERE e.company_id=c.id AND e.status='active') AS active_employees,
       (SELECT COUNT(*) FROM products p WHERE p.company_id=c.id AND p.is_active) AS active_products,
       (SELECT COALESCE(SUM(i.total_amount),0) FROM customer_invoices i WHERE i.company_id=c.id AND i.status='posted' AND i.invoice_date >= date_trunc('month', CURRENT_DATE)::date) AS month_revenue,
       (SELECT COALESCE(SUM(i.total_amount-i.paid_amount),0) FROM customer_invoices i WHERE i.company_id=c.id AND i.status='posted') AS open_receivables,
       (SELECT COALESCE(SUM(b.total_amount-b.paid_amount),0) FROM supplier_bills b WHERE b.company_id=c.id AND b.status='posted') AS open_payables,
       (SELECT COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0) FROM inventory_balances ib WHERE ib.company_id=c.id) AS inventory_value,
       (SELECT COUNT(*) FROM purchase_orders po WHERE po.company_id=c.id AND po.status IN ('draft','submitted','approved')) AS open_purchase_orders,
       (SELECT COUNT(*) FROM customers cu WHERE cu.company_id=c.id AND cu.status='active') AS customer_count,
       (SELECT COUNT(*) FROM suppliers su WHERE su.company_id=c.id AND su.status='active') AS supplier_count,
       (SELECT COUNT(*) FROM warehouses wh WHERE wh.company_id=c.id AND wh.is_active) AS warehouse_count,
       (SELECT COUNT(*) FROM sales_orders so WHERE so.company_id=c.id) AS sales_order_count,
       (SELECT COUNT(*) FROM customer_invoices ci WHERE ci.company_id=c.id AND ci.status='posted') AS invoice_count
      FROM companies c WHERE c.slug=$1 AND c.is_active=TRUE AND c.is_demo=TRUE LIMIT 1`,
    [slug],
  );
  const row = result.rows[0];
  if (!row) throw new Error("The ANERP demo company was not found in the database.");

  const [trend, branches, events, invoices] = await Promise.all([
    query<{ month: string; amount: string }>(
      `SELECT TO_CHAR(m.month_start,'Mon') AS month, COALESCE(SUM(i.total_amount),0)::text AS amount
         FROM generate_series(date_trunc('month',CURRENT_DATE)-interval '5 months',date_trunc('month',CURRENT_DATE),interval '1 month') AS m(month_start)
         LEFT JOIN customer_invoices i ON i.company_id=$1 AND i.status='posted' AND date_trunc('month',i.invoice_date)=m.month_start
        GROUP BY m.month_start ORDER BY m.month_start`,
      [row.id],
    ),
    query<{ name: string; province: string | null; people: string; stock_value: string }>(
      `SELECT b.name,b.province,
              (SELECT COUNT(*) FROM employees e WHERE e.company_id=b.company_id AND e.branch_id=b.id AND e.status='active') AS people,
              (SELECT COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0) FROM inventory_balances ib WHERE ib.company_id=b.company_id AND ib.branch_id=b.id) AS stock_value
         FROM branches b WHERE b.company_id=$1 AND b.is_active ORDER BY b.name`,
      [row.id],
    ),
    query<{ id: string; title: string; detail: string | null; occurred_at: Date; branch: string | null }>(
      `SELECT a.id::text,a.title,a.detail,a.occurred_at,b.name AS branch
         FROM activity_events a LEFT JOIN branches b ON b.id=a.branch_id
        WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 5`,
      [row.id],
    ),
    query<{ number: string; customer: string; date: Date; total: string; balance: string }>(
      `SELECT i.invoice_number AS number,c.name AS customer,i.invoice_date AS date,
              i.total_amount::text AS total,(i.total_amount-i.paid_amount)::text AS balance
         FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
        WHERE i.company_id=$1 AND i.status='posted' ORDER BY i.invoice_date DESC LIMIT 5`,
      [row.id],
    ),
  ]);

  return {
    companyName: row.company_name,
    currency: row.currency,
    branches: number(row.branches),
    activeEmployees: number(row.active_employees),
    activeProducts: number(row.active_products),
    monthRevenue: number(row.month_revenue),
    openReceivables: number(row.open_receivables),
    openPayables: number(row.open_payables),
    inventoryValue: number(row.inventory_value),
    openPurchaseOrders: number(row.open_purchase_orders),
    customerCount: number(row.customer_count),
    supplierCount: number(row.supplier_count),
    warehouseCount: number(row.warehouse_count),
    salesOrderCount: number(row.sales_order_count),
    invoiceCount: number(row.invoice_count),
    revenueTrend: trend.rows.map((point) => ({ month: point.month, amount: number(point.amount) })),
    branchesPreview: branches.rows.map((branch) => ({
      name: branch.name, province: branch.province, people: number(branch.people), stockValue: number(branch.stock_value),
    })),
    recentActivity: events.rows.map((event) => ({
      id: event.id, title: event.title, detail: event.detail,
      occurredAt: event.occurred_at.toISOString(), branch: event.branch,
    })),
    recentInvoices: invoices.rows.map((invoice) => ({
      number: invoice.number, customer: invoice.customer, date: dateText(invoice.date),
      total: number(invoice.total), balance: number(invoice.balance),
    })),
  };
}

export async function getDashboardData(companyId: string, roleCode: string) {
  const canViewSensitive = canViewSensitiveDemoData(roleCode);
  const company = await query<{ id: string; name: string; currency: string }>(
    "SELECT id::text, name, currency FROM companies WHERE id=$1 AND is_active=TRUE AND is_demo=TRUE",
    [companyId],
  );
  if (!company.rows[0]) throw new Error("This account is not assigned to the ANERP demo workspace.");

  const metricsSql = canViewSensitive
    ? `SELECT
        (SELECT COUNT(*) FROM branches WHERE company_id=$1 AND is_active) AS branches,
        (SELECT COUNT(*) FROM employees WHERE company_id=$1 AND status='active') AS active_employees,
        (SELECT COUNT(*) FROM products WHERE company_id=$1 AND is_active) AS active_products,
        (SELECT COALESCE(SUM(total_amount),0) FROM customer_invoices WHERE company_id=$1 AND status='posted' AND invoice_date >= date_trunc('month',CURRENT_DATE)::date) AS month_revenue,
        (SELECT COALESCE(SUM(total_amount-paid_amount),0) FROM customer_invoices WHERE company_id=$1 AND status='posted') AS open_receivables,
        (SELECT COALESCE(SUM(total_amount-paid_amount),0) FROM supplier_bills WHERE company_id=$1 AND status='posted') AS open_payables,
        (SELECT COALESCE(SUM(quantity_on_hand*average_unit_cost),0) FROM inventory_balances WHERE company_id=$1) AS inventory_value,
        (SELECT COUNT(*) FROM purchase_orders WHERE company_id=$1 AND status IN ('draft','submitted','approved')) AS open_purchase_orders`
    : `SELECT
        (SELECT COUNT(*) FROM branches WHERE company_id=$1 AND is_active) AS branches,
        (SELECT COUNT(*) FROM employees WHERE company_id=$1 AND status='active') AS active_employees,
        (SELECT COUNT(*) FROM products WHERE company_id=$1 AND is_active) AS active_products,
        (SELECT COUNT(*) FROM purchase_orders WHERE company_id=$1 AND status IN ('draft','submitted','approved')) AS open_purchase_orders`;

  const [overviewRows, lowStockRows] = await Promise.all([
    query<{
      branches: string; active_employees: string; active_products: string;
      month_revenue?: string; open_receivables?: string; open_payables?: string;
      inventory_value?: string; open_purchase_orders: string;
    }>(metricsSql, [companyId]),
    query<{ count: string }>(
      `SELECT COUNT(*) AS count FROM (
         SELECT p.id FROM products p LEFT JOIN inventory_balances ib ON ib.product_id=p.id AND ib.company_id=p.company_id
          WHERE p.company_id=$1 AND p.is_active GROUP BY p.id,p.reorder_level
         HAVING COALESCE(SUM(ib.quantity_on_hand),0) <= p.reorder_level
       ) low_stock`,
      [companyId],
    ),
  ]);

  const rawMetrics = overviewRows.rows[0];
  const metrics: {
    branches: number; activeEmployees: number; activeProducts: number;
    openPurchaseOrders: number; lowStockItems: number;
    monthRevenue?: number; openReceivables?: number; openPayables?: number; inventoryValue?: number;
  } = {
    branches: number(rawMetrics.branches),
    activeEmployees: number(rawMetrics.active_employees),
    activeProducts: number(rawMetrics.active_products),
    openPurchaseOrders: number(rawMetrics.open_purchase_orders),
    lowStockItems: number(lowStockRows.rows[0]?.count),
  };

  let revenue: RevenuePoint[] = [];
  let activity: { id: string; eventType: string; title: string; detail: string | null; amount?: number | null; occurredAt: string; branchName: string | null }[] = [];
  let invoices: { number: string; date: string; dueDate: string; customer: string; balance?: number }[] = [];

  if (canViewSensitive) {
    const [revenueRows, activityRows, invoiceRows] = await Promise.all([
      query<{ month: string; amount: string }>(
        `SELECT TO_CHAR(months.month_start,'Mon') AS month,COALESCE(SUM(i.total_amount),0)::text AS amount
           FROM generate_series(date_trunc('month',CURRENT_DATE)-interval '5 months',date_trunc('month',CURRENT_DATE),interval '1 month') AS months(month_start)
           LEFT JOIN customer_invoices i ON i.company_id=$1 AND i.status='posted' AND date_trunc('month',i.invoice_date)=months.month_start
          GROUP BY months.month_start ORDER BY months.month_start`,
        [companyId],
      ),
      query<{ id: string; event_type: string; title: string; detail: string | null; amount: string | null; occurred_at: Date; branch_name: string | null }>(
        `SELECT a.id::text,a.event_type,a.title,a.detail,a.amount::text,a.occurred_at,b.name AS branch_name
           FROM activity_events a LEFT JOIN branches b ON b.id=a.branch_id
          WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 7`,
        [companyId],
      ),
      query<{ invoice_number: string; invoice_date: Date; due_date: Date; customer_name: string; total_amount: string; paid_amount: string }>(
        `SELECT i.invoice_number,i.invoice_date,i.due_date,c.name AS customer_name,i.total_amount::text,i.paid_amount::text
           FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
          WHERE i.company_id=$1 AND i.status='posted' ORDER BY i.invoice_date DESC LIMIT 6`,
        [companyId],
      ),
    ]);
    metrics.monthRevenue = number(rawMetrics.month_revenue);
    metrics.openReceivables = number(rawMetrics.open_receivables);
    metrics.openPayables = number(rawMetrics.open_payables);
    metrics.inventoryValue = number(rawMetrics.inventory_value);
    revenue = revenueRows.rows.map((row) => ({ month: row.month, amount: number(row.amount) }));
    activity = activityRows.rows.map((row) => ({
      id: row.id, eventType: row.event_type, title: row.title, detail: row.detail,
      amount: row.amount === null ? null : number(row.amount),
      occurredAt: row.occurred_at.toISOString(), branchName: row.branch_name,
    }));
    invoices = invoiceRows.rows.map((row) => ({
      number: row.invoice_number, date: dateText(row.invoice_date), dueDate: dateText(row.due_date),
      customer: row.customer_name, balance: number(row.total_amount) - number(row.paid_amount),
    }));
  } else {
    const [activityRows, invoiceRows] = await Promise.all([
      query<{ id: string; event_type: string; title: string; occurred_at: Date; branch_name: string | null }>(
        `SELECT a.id::text,a.event_type,a.title,a.occurred_at,b.name AS branch_name
           FROM activity_events a LEFT JOIN branches b ON b.id=a.branch_id
          WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 7`,
        [companyId],
      ),
      query<{ invoice_number: string; invoice_date: Date; due_date: Date; customer_name: string }>(
        `SELECT i.invoice_number,i.invoice_date,i.due_date,c.name AS customer_name
           FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
          WHERE i.company_id=$1 AND i.status='posted' ORDER BY i.invoice_date DESC LIMIT 6`,
        [companyId],
      ),
    ]);
    activity = activityRows.rows.map((row) => ({
      id: row.id, eventType: row.event_type, title: row.title, detail: null,
      occurredAt: row.occurred_at.toISOString(), branchName: row.branch_name,
    }));
    invoices = invoiceRows.rows.map((row) => ({
      number: row.invoice_number, date: dateText(row.invoice_date), dueDate: dateText(row.due_date),
      customer: row.customer_name,
    }));
  }

  return {
    company: company.rows[0],
    metrics,
    revenue,
    activity,
    invoices,
    refreshedAt: new Date().toISOString(),
  };
}

export async function getDemoModuleData(companyId: string, section: DemoDataKey, roleCode: string, submoduleKey?: string): Promise<DemoModuleData> {
  const canViewSensitive = canViewDemoSectionSensitiveData(roleCode, section);
  const company = await query<{ id: string; name: string }>(
    "SELECT id::text,name FROM companies WHERE id=$1 AND is_demo=TRUE AND is_active=TRUE",
    [companyId],
  );
  if (!company.rows[0]) throw new Error("Demo tenant not found.");
  const companyName = company.rows[0].name;

  // Fixtures are synthetic and read-only; sensitive columns are filtered server-side.
  if (submoduleKey) {
    const fixture = getOvaDemoFixture(`${section}.${submoduleKey}`, canViewSensitive);
    if (fixture) return fixture;
  }

  switch (section) {
    case "company": {
      const [members, events] = await Promise.all([
        query<any>(`SELECT cu.role_code, COUNT(*)::text AS members
                      FROM company_user cu
                      JOIN companies c ON c.id=cu.company_id AND c.is_active=TRUE AND c.is_demo=TRUE
                     WHERE cu.company_id=$1 AND cu.is_active=TRUE
                     GROUP BY cu.role_code ORDER BY cu.role_code`, [companyId]),
        query<any>(`SELECT a.event_type,a.title,a.occurred_at::date::text AS date
                      FROM activity_events a
                     WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 15`, [companyId]),
      ]);
      if (submoduleKey === "users") {
        const rows = await query<any>(`SELECT cu.user_id::text AS reference,u.name AS member,cu.role_code,
                                                COALESCE(b.name,'Company-wide') AS branch,
                                                CASE WHEN cu.is_active THEN 'Active' ELSE 'Inactive' END AS status,
                                                COALESCE(to_char(cu.access_expires_at::date,'YYYY-MM-DD'),'No expiry') AS access_expiry
                                           FROM company_user cu
                                           JOIN users u ON u.id=cu.user_id
                                           LEFT JOIN branches b ON b.id=cu.branch_id AND b.company_id=cu.company_id
                                          WHERE cu.company_id=$1
                                          ORDER BY u.name LIMIT 100`, [companyId]);
        return {
          title: "Users & memberships",
          description: "Synthetic company membership records with role, branch scope and access-expiry status. Passwords, authentication secrets and personal contact fields are never shown.",
          stats: [
            { label: "Membership records", value: String(rows.rows.length), hint: "Company-scoped demo accounts" },
            { label: "Active memberships", value: String(rows.rows.filter((row: any) => row.status === "Active").length), hint: "Current synthetic access" },
            { label: "Recent admin events", value: String(events.rows.length), hint: "Recent demo administration events" },
          ],
          tables: [{
            title: "Company user memberships",
            description: "Read-only account and branch assignment reference. Role changes are performed only in the customer OVA.",
            columns: [
              { key: "reference", label: "User ref", emphasis: true },
              { key: "member", label: "Member" },
              { key: "role_code", label: "Company role" },
              { key: "branch", label: "Operating location" },
              { key: "access_expiry", label: "Access expiry" },
              { key: "status", label: "Status" },
            ],
            rows: rows.rows,
          }],
        };
      }
      if (submoduleKey === "roles") {
        const owner = roleCode === "owner" || roleCode === "admin";
        const permitted = (codes: string[]) => owner || codes.some((code) => hasDemoPermission(roleCode, code));
        // Mirrors CompanyModuleCatalog::all() and its conservative legacy-to-CRUD
        // default mapping. The web demo never applies these rights to a live OVA.
        const scopes = [
          { module: "Company", submodule: "Users & memberships", read: ["crud.company.users.read"], create: ["users.manage"], update: ["users.manage"], audit: false },
          { module: "Company", submodule: "Roles & CRUD permissions", read: ["crud.company.roles.read"], create: ["roles.manage"], update: ["roles.manage"], audit: false },
          { module: "Company", submodule: "System & appliance settings", read: ["crud.company.system-settings.read"], create: [], update: ["company.settings.manage"], audit: false },
          { module: "Company", submodule: "Approval workflows", read: ["crud.company.approval-policies.read"], create: ["approval.policies.manage"], update: ["approval.policies.manage"], audit: false },
          { module: "Inventory", submodule: "Products & catalogue", read: ["inventory.products.view"], create: ["inventory.manage"], update: ["inventory.manage"], audit: false },
          { module: "Inventory", submodule: "Warehouses", read: ["inventory.warehouses.view"], create: ["warehouse.manage"], update: ["warehouse.manage", "warehouse.receive", "warehouse.dispatch"], audit: false },
          { module: "Inventory", submodule: "Stock movements", read: ["inventory.movements.view"], create: ["inventory.manage"], update: ["inventory.manage", "inventory.receive", "inventory.transfer"], audit: false },
          { module: "Inventory", submodule: "Stock counts & adjustments", read: ["inventory.counts.view"], create: [], update: ["inventory.adjust.approve"], audit: false },
          { module: "Inventory", submodule: "Replenishment", read: ["inventory.replenishment.view"], create: ["inventory.replenishment.manage"], update: ["inventory.replenishment.manage"], audit: false },
          { module: "Inventory", submodule: "Warehouse bins & quarantine", read: ["inventory.bins.view"], create: ["warehouse.manage"], update: ["warehouse.manage", "warehouse.receive", "warehouse.dispatch", "inventory.adjust.approve"], audit: false },
          { module: "Inventory", submodule: "Transfer reconciliation", read: ["inventory.transfers.view"], create: [], update: ["inventory.transfer"], audit: false },
          { module: "Procurement", submodule: "Suppliers", read: ["procurement.suppliers.view"], create: ["procurement.create"], update: [], audit: false },
          { module: "Procurement", submodule: "Purchase orders", read: ["procurement.orders.view"], create: ["procurement.create", "procurement.submit"], update: ["procurement.approve", "procurement.receive"], audit: false },
          { module: "Procurement", submodule: "Supplier invoice matching", read: ["procurement.matching.view"], create: [], update: ["procurement.invoice.approve"], audit: false },
          { module: "Procurement", submodule: "Import assessments", read: ["procurement.imports.view"], create: ["procurement.create"], update: [], audit: false },
          { module: "Procurement", submodule: "Supplier stock returns", read: ["procurement.returns.view"], create: ["procurement.create"], update: ["procurement.receive"], audit: false },
          { module: "Finance", submodule: "Finance overview", read: ["finance.overview.view"], create: ["finance.create"], update: [], audit: false },
          { module: "Finance", submodule: "General ledger journals", read: ["finance.journals.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Supplier bills", read: ["finance.bills.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Customer invoices", read: ["finance.invoices.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Supplier payments", read: ["finance.payments.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Customer receipts", read: ["finance.receipts.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Customer statements & reminders", read: ["finance.statements.view"], create: ["finance.create"], update: [], audit: false },
          { module: "Finance", submodule: "Credit, debit notes & refunds", read: ["finance.credit-notes.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Supplier credit notes", read: ["finance.supplier-credit-notes.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Banking & reconciliation", read: ["finance.banking.view"], create: [], update: ["finance.reconcile"], audit: false },
          { module: "Finance", submodule: "Foreign exchange rates", read: ["finance.fx.view"], create: ["finance.fx.manage"], update: ["finance.fx.manage", "finance.fx.approve"], audit: false },
          { module: "Finance", submodule: "GST summary", read: ["finance.gst-summary.view"], create: [], update: [], audit: false },
          { module: "Finance", submodule: "GST returns", read: ["finance.gst-returns.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "GST withholding certificates", read: ["finance.gst-withholding.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Finance", submodule: "Section 65A withholding", read: ["finance.section-65a.view"], create: ["finance.create"], update: ["finance.post"], audit: false },
          { module: "Sales", submodule: "Sales orders", read: ["sales.orders.view"], create: ["sales.create"], update: ["sales.approve", "sales.fulfill"], audit: false },
          { module: "Sales", submodule: "Customer price lists", read: ["sales.pricing.view"], create: ["sales.pricing.manage"], update: ["sales.pricing.manage", "sales.price.override"], audit: false },
          { module: "Merchandising", submodule: "Campaigns & assortment plans", read: ["merchandising.view"], create: ["merchandising.create"], update: ["merchandising.manage", "approval.manage.merchandising"], audit: false },
          { module: "Sales", submodule: "Point of Sale", read: ["sales.pos.view"], create: ["sales.create"], update: ["sales.approve"], audit: false },
          { module: "Sales", submodule: "Customer sales returns", read: ["sales.returns.view"], create: ["sales.create"], update: ["sales.approve"], audit: false },
          { module: "Sales", submodule: "Delivery runs", read: ["sales.delivery.view"], create: [], update: ["sales.fulfill"], audit: false },
          { module: "Human Resources", submodule: "Employee records", read: ["hr.people.view"], create: ["hr.manage"], update: ["hr.manage"], audit: false },
          { module: "Human Resources", submodule: "Leave management", read: ["hr.leave.view"], create: ["hr.leave.submit"], update: ["hr.leave.approve"], audit: false },
          { module: "Human Resources", submodule: "Attendance", read: ["hr.attendance.view"], create: ["hr.manage"], update: ["hr.manage"], audit: false },
          { module: "Payroll", submodule: "Payroll runs", read: ["payroll.runs.view"], create: ["payroll.create"], update: ["payroll.approve"], audit: false },
          { module: "Payroll", submodule: "Payslips", read: ["payroll.payslips.view"], create: [], update: [], audit: false },
          { module: "Reporting", submodule: "Reports", read: ["reports.overview.view"], create: [], update: [], audit: false },
          { module: "Audit", submodule: "Finance audit", read: ["audit.view.finance"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Human Resources audit", read: ["audit.view.hr"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Payroll audit", read: ["audit.view.payroll"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Sales & POS audit", read: ["audit.view.sales"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Inventory & warehouse audit", read: ["audit.view.inventory"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Procurement audit", read: ["audit.view.procurement"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Merchandising audit", read: ["audit.view.merchandising"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "User & membership audit", read: ["audit.view.users"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "System & security audit", read: ["audit.view.system"], create: [], update: [], audit: true },
          { module: "Audit", submodule: "Reporting & export audit", read: ["audit.view.reports"], create: [], update: [], audit: true },
          { module: "Integrations", submodule: "EFTPOS provider connections", read: ["integrations.eftpos.view"], create: ["company.settings.manage"], update: ["company.settings.manage"], audit: false },
        ];
        const crudRows = scopes.map((scope) => ({
          module: scope.module,
          submodule: scope.submodule,
          read: permitted(scope.read) ? "Allowed" : "Not granted",
          create: scope.audit ? "Not applicable" : (permitted(scope.create) ? "Allowed" : "Not granted"),
          update: scope.audit ? "Not applicable" : (permitted(scope.update) ? "Allowed" : "Not granted"),
          delete: scope.audit ? "Not applicable" : (owner ? "Allowed" : "Not granted"),
        }));
        return {
          title: "Roles & CRUD permissions",
          description: "Full read-only view of the OVA CompanyModuleCatalog: every company, inventory, procurement, finance, sales, HR, payroll, reporting, audit and integration submodule. Rights are estimated from the shipped baseline CompanyPermissionMap and the OVA's default CRUD mapping; company-specific role customisations remain local to that appliance.",
          stats: [
            { label: "Selected role", value: roleCode.replaceAll("_", " "), hint: "Switch demo roles to compare access" },
            { label: "Submodules listed", value: String(crudRows.length), hint: "Complete baseline catalogue, including finance workspace scopes" },
            { label: "Delete default", value: owner ? "Owner/admin only" : "Not granted", hint: "Audit is always read-only; other deletes require an explicit OVA grant" },
          ],
          tables: [{
            title: "Read / Create / Update / Delete by OVA submodule",
            description: "This synthetic table is explanatory only. The live OVA evaluates tenant-configured CRUD codes on every request; this web demo cannot alter those rights or execute writes.",
            columns: [
              { key: "module", label: "Module" }, { key: "submodule", label: "Submodule", emphasis: true },
              { key: "read", label: "Read" }, { key: "create", label: "Create" }, { key: "update", label: "Update" }, { key: "delete", label: "Delete" },
            ],
            rows: crudRows,
          }],
        };
      }
      if (submoduleKey === "approval-policies") {
        const policies = [
          { department: "Finance", scope: "Payments, journals and finance records", approver: "Finance HOD", policy: "Required for generic changes", direct: "Owner, Admin, Finance HOD", note: "Native posting actions keep their dedicated controls" },
          { department: "Human Resources", scope: "Employee records and HR changes", approver: "HR HOD", policy: "Required for generic changes", direct: "Owner, Admin, HR HOD", note: "Leave decisions use the native leave workflow" },
          { department: "Payroll", scope: "Payroll administration", approver: "Payroll HOD", policy: "Required for generic changes", direct: "Owner, Admin, Payroll HOD", note: "Final payroll approval remains a native control" },
          { department: "Sales", scope: "Sales administration", approver: "Sales Approver / RSM", policy: "Required for generic changes", direct: "Owner, Admin, Sales Approver, RSM", note: "Order approval and dispatch retain native workflows" },
          { department: "Inventory", scope: "Inventory administration", approver: "Warehouse HOD", policy: "Required for generic changes", direct: "Owner, Admin, Warehouse HOD", note: "Stock counts use independent native approval" },
          { department: "Procurement", scope: "Procurement administration", approver: "Procurement HOD", policy: "Required for generic changes", direct: "Owner, Admin, Procurement HOD", note: "PO approval and goods receiving retain native workflows" },
        ];
        return {
          title: "Approval policies",
          description: "Read-only illustration of OVA approval defaults. Company administrators configure actions and approver/direct-action roles locally; this hosted sample cannot change a policy.",
          stats: [
            { label: "Departments", value: String(policies.length), hint: "Core operational approval scopes" },
            { label: "Default approver", value: "Department HOD", hint: "Varies by module" },
            { label: "Approval execution", value: "Disabled", hint: "Read-only web preview" },
          ],
          tables: [{
            title: "Approval routing defaults",
            description: "Native posting, payroll approval, PO approval and stock-count actions are not duplicated by the generic CRUD approval queue.",
            columns: [
              { key: "department", label: "Department", emphasis: true }, { key: "scope", label: "Scope" },
              { key: "approver", label: "Approver role" }, { key: "policy", label: "Policy" },
              { key: "direct", label: "May act directly" }, { key: "note", label: "Native workflow note" },
            ],
            rows: policies,
          }],
        };
      }
      if (submoduleKey === "system-settings") {
        const settings = [
          { setting: "SMTP profile", value: "Configured locally", purpose: "Company outbound mail and password recovery" },
          { setting: "Host / IP / DNS", value: "OVA host settings", purpose: "Network interface, static IP, gateway and DNS" },
          { setting: "Time / NTP", value: "OVA host settings", purpose: "Timezone and NTP server synchronisation" },
          { setting: "Notifications", value: "Provider configured locally", purpose: "Email and optional HTTPS SMS gateway" },
          { setting: "Backups", value: "PostgreSQL archive", purpose: "Scheduled backup, verification, restore and retention" },
          { setting: "Licence", value: "Central entitlement", purpose: "Status, expiry and renewal; signed entitlement is not locally editable" },
        ];
        return {
          title: "OVA system settings",
          description: "Company Admin controls shipped in the OVA. SMTP credentials, IP values, tokens and licensing secrets are intentionally not mirrored into this Web demo.",
          stats: [
            { label: "Settings groups", value: String(settings.length), hint: "Local appliance configuration" },
            { label: "Credentials", value: "Hidden", hint: "Never copied to the hosted demo" },
            { label: "Apply host changes", value: "VM console", hint: "Operator-controlled appliance action" },
          ],
          tables: [{
            title: "System settings coverage",
            description: "The OVA applies SMTP and application settings in-app. Network, hostname and NTP changes require the generated operator script on the VM.",
            columns: [
              { key: "setting", label: "Setting", emphasis: true }, { key: "value", label: "Where configured" }, { key: "purpose", label: "Purpose" },
            ],
            rows: settings,
          }],
        };
      }
      if (submoduleKey === "system-operations") {
        const operations = [
          { operation: "Manual PostgreSQL backup", permission: "system.backup.run", behavior: "Create and verify a custom-format database archive", safety: "Private persistent storage; archive verification before listing" },
          { operation: "Database restore", permission: "system.database.restore", behavior: "Restore selected archive after typed company confirmation", safety: "Selected archive re-verified; pre-restore safety snapshot retained" },
          { operation: "Database repair", permission: "system.database.repair", behavior: "Safety backup, REINDEX and VACUUM ANALYZE", safety: "Maintenance window and typed confirmation required" },
          { operation: "Clear application cache", permission: "system.cache.clear", behavior: "Clear Laravel optimized application caches", safety: "Does not delete ERP records or backup archives" },
          { operation: "Network ping / DNS", permission: "system.network.diagnostics", behavior: "Bounded DNS resolution and ICMP ping from the guest", safety: "Host names validated; bounded process timeout" },
          { operation: "Scheduler status", permission: "system.scheduler.view", behavior: "Registered job schedule plus last shared-volume heartbeat", safety: "Heartbeat freshness does not prove that the backup job succeeded" },
          { operation: "Application logs", permission: "system.logs.view", behavior: "Read a bounded tail of application log files", safety: "Does not replace Docker or Ubuntu system journal review" },
          { operation: "Host network / NTP plan", permission: "system.network.configure", behavior: "Generate a guest configuration script for operator execution", safety: "VM-console execution with Netplan and host setting rollback" },
          { operation: "Licence revalidation", permission: "system.license.revalidate", behavior: "Ask the central licensing service to validate the signed entitlement", safety: "Local administrator cannot edit or bypass signed entitlements" },
          { operation: "Employee login deletion", permission: "system.users.delete", behavior: "Delete only after role resignation and encrypted archive", safety: "Account is retained when archive creation fails or other company memberships remain" },
        ].map((row) => ({ ...row, access: roleCode === "owner" || roleCode === "admin" || hasDemoPermission(roleCode, row.permission) ? "Assigned" : "Not assigned" }));
        return {
          title: "System operations",
          description: "Read-only reference to local Company Admin operations in the OVA. The website does not access the appliance host, PostgreSQL database, files, scheduler or licensing runtime.",
          stats: [
            { label: "Operation groups", value: String(operations.length), hint: "OVA-local functions" },
            { label: "Selected role", value: roleCode.replaceAll("_", " "), hint: "Baseline role permissions" },
            { label: "Remote execution", value: "Disabled", hint: "Web demo cannot run host actions" },
          ],
          tables: [{
            title: "Company Admin system operations",
            description: "Access is permission-gated in the live OVA. The table is descriptive only and never executes an operation.",
            columns: [
              { key: "operation", label: "Operation", emphasis: true }, { key: "permission", label: "Required permission" },
              { key: "access", label: "Role access" }, { key: "behavior", label: "Behavior" }, { key: "safety", label: "Safety / limitation" },
            ],
            rows: operations,
          }],
        };
      }
      if (submoduleKey === "audit") {
        return {
          title: "Company Admin audit",
          description: "Company-wide administrative activity, separate from department-scoped Audit HOD, Audit Manager and Audit Staff investigations.",
          stats: [
            { label: "Company role groups", value: String(members.rows.length), hint: "Synthetic tenant memberships" },
            { label: "Recent admin events", value: String(events.rows.length), hint: "Synthetic activity records" },
          ],
          tables: [
            { title: "Company role distribution", description: "Baseline role groups in the synthetic tenant.", columns: [
              { key: "role_code", label: "Role", emphasis: true }, { key: "members", label: "Members", align: "right" },
            ], rows: members.rows },
            { title: "Recent company-wide activity", description: "Synthetic administrative events only.", columns: [
              { key: "date", label: "Date" }, { key: "event_type", label: "Event type" }, { key: "title", label: "Activity", emphasis: true },
            ], rows: events.rows },
          ],
        };
      }
      return {
        title: "Company Administration",
        description: "Read-only company membership and administrative summaries from the synthetic tenant. The hosted demo does not provision or change live OVA users.",
        stats: [
          { label: "Active role groups", value: String(members.rows.length), hint: "Synthetic membership roles" },
          { label: "Active members", value: String(members.rows.reduce((sum: number, row: any) => sum + number(row.members), 0)), hint: "Synthetic company users" },
          { label: "Recent events", value: String(events.rows.length), hint: "Latest demo activity" },
        ],
        tables: [
          { title: "Company role distribution", description: "Role codes reflect the OVA baseline role catalogue; customer-specific changes are configured in the live OVA.", columns: [
            { key: "role_code", label: "Role", emphasis: true }, { key: "members", label: "Members", align: "right" },
          ], rows: members.rows },
          { title: "Recent company activity", description: "Synthetic audit-style events; no personal contact details are exposed.", columns: [
            { key: "date", label: "Date" }, { key: "event_type", label: "Event type" }, { key: "title", label: "Activity", emphasis: true },
          ], rows: events.rows },
        ],
      };
    }
    case "notifications": {
      const rows = [
        { date: "2026-12-09 09:15", type: "approval_required", title: "Employee update awaiting HR review", message: "A staff request is waiting for HR HOD review.", status: "Unread" },
        { date: "2026-12-08 14:42", type: "system", title: "Scheduled backup verified", message: "The synthetic appliance reports a verified PostgreSQL archive.", status: "Read" },
        { date: "2026-12-08 11:03", type: "approval_decision", title: "Purchase order approved", message: "A procurement request received an approval decision.", status: "Read" },
      ];
      return {
        title: "Notification inbox",
        description: "A sample of per-user in-app notifications generated by approval and system events. This web demo does not send email/SMS or read actual OVA notifications.",
        stats: [
          { label: "Notifications", value: String(rows.length), hint: "Synthetic inbox items" },
          { label: "Unread", value: String(rows.filter((row) => row.status === "Unread").length), hint: "Demo state only" },
          { label: "Email / SMS", value: "Not sent", hint: "No external provider calls" },
        ],
        tables: [{
          title: "Your notifications",
          description: "The live OVA stores company-scoped in-app notifications and attempts configured email and optional SMS delivery.",
          columns: [
            { key: "date", label: "Date" }, { key: "type", label: "Type" },
            { key: "title", label: "Notification", emphasis: true }, { key: "message", label: "Message" },
            { key: "status", label: "Inbox status" },
          ],
          rows,
        }],
      };
    }
    case "audit": {
      const samples = [
        { scope: "finance", date: "2026-12-08", actor: "Finance HOD", role_at_time: "finance_hod", action: "payment.post", target: "Supplier payment DEMO-PAY-104", outcome: "success", before: "Draft", after: "Posted" },
        { scope: "hr", date: "2026-12-08", actor: "HR Manager", role_at_time: "hr_manager", action: "employee.update", target: "Employee DEMO-EMP-021", outcome: "approval_pending", before: "Department: Sales", after: "Department: Operations" },
        { scope: "payroll", date: "2026-12-07", actor: "Payroll HOD", role_at_time: "payroll_hod", action: "payroll.approve", target: "Payroll DEMO-PAYRUN-06", outcome: "success", before: "Prepared", after: "Approved" },
        { scope: "sales", date: "2026-12-07", actor: "Sales Staff", role_at_time: "sales_staff", action: "sales-order.create", target: "Sales order DEMO-SO-118", outcome: "success", before: "Not present", after: "Draft" },
        { scope: "inventory", date: "2026-12-06", actor: "Warehouse HOD", role_at_time: "warehouse_hod", action: "stock-count.approve", target: "Stock count DEMO-SC-023", outcome: "success", before: "Variance: 4", after: "Posted variance: 4" },
        { scope: "procurement", date: "2026-12-06", actor: "Procurement HOD", role_at_time: "procurement_hod", action: "purchase-order.approve", target: "Purchase order DEMO-PO-092", outcome: "success", before: "Submitted", after: "Approved" },
        { scope: "users", date: "2026-12-05", actor: "Company Admin", role_at_time: "company_admin", action: "membership.role-change", target: "User DEMO-USER-014", outcome: "success", before: "warehouse_staff", after: "warehouse_manager" },
        { scope: "system", date: "2026-12-05", actor: "IT Manager", role_at_time: "it_manager", action: "system.smtp-test", target: "Company mail profile", outcome: "success", before: "Not tested", after: "Connection verified" },
        { scope: "reports", date: "2026-12-04", actor: "Finance Manager", role_at_time: "finance_manager", action: "report.export", target: "Report: Supplier ageing", outcome: "success", before: "No export", after: "CSV export requested" },
      ];
      const allowedScopes = ["finance", "hr", "payroll", "sales", "inventory", "procurement", "users", "system", "reports"]
        .filter((scope) => hasDemoPermission(roleCode, `audit.view.${scope}`));
      const scopedRows = samples.filter((row) => allowedScopes.includes(row.scope) && (!submoduleKey || row.scope === submoduleKey));
      const label = submoduleKey ? submoduleKey[0].toUpperCase() + submoduleKey.slice(1) : "Assigned departments";
      return {
        title: submoduleKey ? `${label} audit` : "Department Audit",
        description: "Synthetic audit records only. In the OVA, the audit module enforces the user's assigned department scope and records the actor's role at the time of each event.",
        stats: [
          { label: "Assigned audit scopes", value: String(allowedScopes.length), hint: "Derived from this demo role" },
          { label: "Visible events", value: String(scopedRows.length), hint: "Synthetic, read-only records" },
          { label: "Audit writes", value: "Disabled", hint: "Investigation only" },
        ],
        tables: [{
          title: submoduleKey ? `${label} investigation trail` : "Assigned audit investigation trails",
          description: "Before/after summaries, actor, role-at-time, target, action and outcome. Illustrative sample rows, not live company evidence.",
          columns: [
            { key: "date", label: "Date" }, { key: "actor", label: "Actor", emphasis: true },
            { key: "role_at_time", label: "Role at time" }, { key: "action", label: "Action" },
            { key: "target", label: "Target" }, { key: "outcome", label: "Outcome" },
            { key: "before", label: "Before" }, { key: "after", label: "After" },
          ],
          rows: scopedRows,
        }],
      };
    }
    case "approvals": {
      const requests = [
        { reference: "APR-DEMO-041", department: "Human Resources", module: "HR", submodule: "Employee records", action: "Update", requester: "HR Manager", approver: "HR HOD", requested_at: "2026-12-09", status: "Pending", summary: "Update employee reporting line" },
        { reference: "APR-DEMO-040", department: "Finance", module: "Finance", submodule: "Supplier payments", action: "Create", requester: "Accountant", approver: "Finance HOD", requested_at: "2026-12-09", status: "Pending", summary: "Prepare supplier payment record" },
        { reference: "APR-DEMO-039", department: "Inventory", module: "Inventory", submodule: "Products", action: "Update", requester: "Inventory Manager", approver: "Warehouse HOD", requested_at: "2026-12-08", status: "Approved", summary: "Update reorder threshold" },
        { reference: "APR-DEMO-038", department: "Procurement", module: "Procurement", submodule: "Suppliers", action: "Update", requester: "Procurement Manager", approver: "Procurement HOD", requested_at: "2026-12-08", status: "Rejected", summary: "Change supplier settlement details" },
      ];
      return {
        title: "Approval inbox",
        description: "Synthetic requests illustrating the OVA approval workflow. The live OVA stages changes, prevents self-approval, records the initiator's MFA state and replays approved work transactionally. This website cannot approve or execute requests.",
        stats: [
          { label: "Pending requests", value: String(requests.filter((row) => row.status === "Pending").length), hint: "Synthetic queue" },
          { label: "Approved", value: String(requests.filter((row) => row.status === "Approved").length), hint: "Sample outcomes" },
          { label: "Rejected", value: String(requests.filter((row) => row.status === "Rejected").length), hint: "Sample outcomes" },
        ],
        tables: [{
          title: "Approval requests",
          description: "Only roles with the OVA approval.inbox permission see this read-only demo route.",
          columns: [
            { key: "reference", label: "Reference", emphasis: true }, { key: "department", label: "Department" },
            { key: "module", label: "Module" }, { key: "submodule", label: "Submodule" },
            { key: "action", label: "Action" }, { key: "requester", label: "Requested by" },
            { key: "approver", label: "Assigned approver" }, { key: "requested_at", label: "Requested" },
            { key: "status", label: "Status" }, { key: "summary", label: "Summary" },
          ],
          rows: requests,
        }],
      };
    }
    case "integrations": {
      return {
        title: "Integrations",
        description: "Read-only illustration of the OVA's EFTPOS provider connection and adapter area. These are synthetic sample settings, not live credentials or active provider connections.",
        stats: [
          { label: "Integration areas", value: "1", hint: "EFTPOS provider adapters" },
          { label: "Credentials", value: "Hidden", hint: "No secrets exposed in demo" },
          { label: "Write access", value: "Disabled", hint: "Read-only evaluation" },
        ],
        tables: [{
          title: "EFTPOS integration catalogue",
          description: "Provider configuration is administered locally in the OVA by authorised company IT staff.",
          columns: [
            { key: "provider", label: "Provider", emphasis: true },
            { key: "purpose", label: "Purpose" },
            { key: "status", label: "Demo state" },
          ],
          rows: [
            { provider: "Configurable HMAC/JSON adapter", purpose: "Normalise provider event callbacks", status: "Illustrative only" },
            { provider: "Provider certification", purpose: "Verify event signature and payload mapping", status: "Not connected" },
          ],
        }],
      };
    }
    case "hr": {
      const rows = await query<any>(`SELECT e.employee_number AS ref,concat(e.first_name,' ',e.last_name) AS employee,
                                             e.department,e.position,b.name AS branch,e.status
                                        FROM employees e LEFT JOIN branches b ON b.id=e.branch_id
                                       WHERE e.company_id=$1 ORDER BY e.employee_number LIMIT 50`, [companyId]);
      const departments = new Set(rows.rows.map((row: any) => row.department).filter(Boolean));
      return {
        title: "Human Resources",
        description: "Synthetic employee directory and HR workspace summaries. Leave and attendance are shown as read-only samples; no personnel changes can be submitted.",
        stats: [
          { label: "Team members", value: String(rows.rows.length), hint: "Synthetic directory records" },
          { label: "Departments", value: String(departments.size), hint: "Sample organisation structure" },
          { label: "Active employees", value: String(rows.rows.filter((row: any) => row.status === "active").length), hint: "Current demo records" },
        ],
        tables: [{
          title: "Employee directory",
          description: "Visible only to demo roles with the OVA hr.view permission.",
          columns: [
            { key: "ref", label: "Employee number", emphasis: true },
            { key: "employee", label: "Employee" },
            { key: "department", label: "Department" },
            { key: "position", label: "Position" },
            { key: "branch", label: "Branch" },
            { key: "status", label: "Status" },
          ],
          rows: rows.rows,
        }],
      };
    }
    case "payroll": {
      const rows = canViewSensitive
        ? await query<any>(`SELECT period_start::text AS from,period_end::text AS to,status,
                                   employee_count::text AS employees,gross_pay::text AS gross,net_pay::text AS net
                              FROM payroll_runs WHERE company_id=$1 ORDER BY period_start DESC LIMIT 24`, [companyId])
        : await query<any>(`SELECT period_start::text AS from,period_end::text AS to,status,
                                   employee_count::text AS employees
                              FROM payroll_runs WHERE company_id=$1 ORDER BY period_start DESC LIMIT 24`, [companyId]);
      return {
        title: "Payroll",
        description: canViewSensitive
          ? "Synthetic payroll periods and aggregate payroll values. No payroll run can be created, approved or posted in the demo."
          : "Synthetic payroll-period status. Gross and net values are withheld for this role.",
        stats: [
          { label: "Payroll periods", value: String(rows.rows.length), hint: "Synthetic payroll runs" },
          { label: "Completed periods", value: String(rows.rows.filter((row: any) => row.status === "approved" || row.status === "posted").length), hint: "Sample workflow status" },
        ],
        tables: [{
          title: "Payroll run register",
          description: "The live OVA separately enforces payroll.view, payroll.create and payroll.approve.",
          columns: canViewSensitive ? [
            { key: "from", label: "Period from" }, { key: "to", label: "Period to" },
            { key: "employees", label: "Employees", align: "right" }, { key: "gross", label: "Gross", align: "right" },
            { key: "net", label: "Net", align: "right" }, { key: "status", label: "Status" },
          ] : [
            { key: "from", label: "Period from" }, { key: "to", label: "Period to" },
            { key: "employees", label: "Employees", align: "right" }, { key: "status", label: "Status" },
          ],
          rows: rows.rows,
        }],
      };
    }
    case "merchandising": {
      return {
        title: "Merchandising",
        description: "Synthetic campaign planning, product assortment and promotional placement for the evaluation company.",
        stats: [{ label: "Campaigns", value: "0", hint: "No campaign records loaded" }],
        tables: [],
      };
    }
    case "sales": {
      const [invoices, orders, metrics] = await Promise.all([
        canViewSensitive
          ? query<any>(`SELECT i.invoice_number AS ref,c.name AS customer,i.invoice_date::text AS date,i.due_date::text AS due,
                              i.total_amount::text AS total,i.paid_amount::text AS paid,(i.total_amount-i.paid_amount)::text AS balance,i.status
                         FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
                        WHERE i.company_id=$1 ORDER BY i.invoice_date DESC LIMIT 25`, [companyId])
          : query<any>(`SELECT i.invoice_number AS ref,c.name AS customer,i.invoice_date::text AS date,i.due_date::text AS due,i.status
                         FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
                        WHERE i.company_id=$1 ORDER BY i.invoice_date DESC LIMIT 25`, [companyId]),
        canViewSensitive
          ? query<any>(`SELECT so.order_number AS ref,c.name AS customer,so.order_date::text AS date,so.status,so.total_amount::text AS total
                         FROM sales_orders so JOIN customers c ON c.id=so.customer_id
                        WHERE so.company_id=$1 ORDER BY so.order_date DESC LIMIT 25`, [companyId])
          : query<any>(`SELECT so.order_number AS ref,c.name AS customer,so.order_date::text AS date,so.status
                         FROM sales_orders so JOIN customers c ON c.id=so.customer_id
                        WHERE so.company_id=$1 ORDER BY so.order_date DESC LIMIT 25`, [companyId]),
        canViewSensitive
          ? query<any>(`SELECT COUNT(*)::text AS docs,COALESCE(SUM(total_amount-paid_amount),0)::text AS balance,
                              COALESCE(SUM(total_amount),0)::text AS volume
                         FROM customer_invoices WHERE company_id=$1 AND status='posted'`, [companyId])
          : query<any>(`SELECT COUNT(*)::text AS docs FROM customer_invoices WHERE company_id=$1 AND status='posted'`, [companyId]),
      ]);
      return {
        title: "Sales & receivables",
        description: canViewSensitive
          ? "Customer invoices, sales orders and balances for the synthetic " + companyName + " tenant."
          : "Browse synthetic invoices and sales orders. Invoice totals, settlements, receivables and other monetary values are hidden for this role.",
        stats: canViewSensitive ? [
          { label: "Posted invoices", value: String(metrics.rows[0].docs), hint: "Synthetic demo ledger" },
          { label: "Sales orders", value: String(orders.rows.length), hint: "Synthetic order register" },
          { label: "Invoice volume", value: money(metrics.rows[0].volume), hint: "Posted invoice totals" },
          { label: "Open customer balance", value: money(metrics.rows[0].balance), hint: "Outstanding demo receivables" },
        ] : [
          { label: "Posted invoices", value: String(metrics.rows[0].docs), hint: "Synthetic demo ledger" },
          { label: "Sales orders", value: String(orders.rows.length), hint: "Synthetic order register" },
          { label: "Invoice records shown", value: String(invoices.rows.length), hint: "Latest synthetic documents" },
        ],
        tables: [
          { title: "Customer invoices", description: "Synthetic invoice register · latest first", columns: canViewSensitive ? [
            {key:"ref",label:"Invoice",emphasis:true},{key:"customer",label:"Customer"},{key:"date",label:"Invoice date"},
            {key:"due",label:"Due date"},{key:"total",label:"Total",align:"right"},{key:"paid",label:"Paid",align:"right"},
            {key:"balance",label:"Balance",align:"right"},{key:"status",label:"Status"}
          ] : [
            {key:"ref",label:"Invoice",emphasis:true},{key:"customer",label:"Customer"},{key:"date",label:"Invoice date"},
            {key:"due",label:"Due date"},{key:"status",label:"Status"}
          ], rows: invoices.rows },
          { title: "Sales orders", description: "Demo order register", columns: canViewSensitive ? [
            {key:"ref",label:"Order",emphasis:true},{key:"customer",label:"Customer"},{key:"date",label:"Order date"},
            {key:"total",label:"Order value",align:"right"},{key:"status",label:"Status"}
          ] : [
            {key:"ref",label:"Order",emphasis:true},{key:"customer",label:"Customer"},{key:"date",label:"Order date"},
            {key:"status",label:"Status"}
          ], rows: orders.rows },
        ],
      };
    }
    case "inventory": {
      const [products, movement, metrics] = await Promise.all([
        canViewSensitive
          ? query<any>(`SELECT p.sku,p.name AS product,p.category,w.name AS warehouse,b.name AS branch,
                               COALESCE(SUM(ib.quantity_on_hand),0)::text AS on_hand,p.reorder_level::text AS reorder_at,
                               COALESCE(AVG(ib.average_unit_cost),p.standard_cost)::text AS unit_cost,
                               COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0)::text AS stock_value
                          FROM products p LEFT JOIN inventory_balances ib ON ib.product_id=p.id AND ib.company_id=p.company_id
                          LEFT JOIN warehouses w ON w.id=ib.warehouse_id LEFT JOIN branches b ON b.id=ib.branch_id
                         WHERE p.company_id=$1 AND p.is_active
                         GROUP BY p.id,p.sku,p.name,p.category,w.name,b.name,p.reorder_level,p.standard_cost
                         ORDER BY p.name LIMIT 50`, [companyId])
          : query<any>(`SELECT p.sku,p.name AS product,p.category,w.name AS warehouse,b.name AS branch,
                               COALESCE(SUM(ib.quantity_on_hand),0)::text AS on_hand,p.reorder_level::text AS reorder_at
                          FROM products p LEFT JOIN inventory_balances ib ON ib.product_id=p.id AND ib.company_id=p.company_id
                          LEFT JOIN warehouses w ON w.id=ib.warehouse_id LEFT JOIN branches b ON b.id=ib.branch_id
                         WHERE p.company_id=$1 AND p.is_active
                         GROUP BY p.id,p.sku,p.name,p.category,w.name,b.name,p.reorder_level
                         ORDER BY p.name LIMIT 50`, [companyId]),
        canViewSensitive
          ? query<any>(`SELECT sm.reference AS ref,p.name AS product,sm.movement_type AS movement,sm.quantity::text AS quantity,
                               sm.unit_cost::text AS unit_cost,sm.occurred_at::date::text AS date
                          FROM stock_movements sm JOIN products p ON p.id=sm.product_id
                         WHERE sm.company_id=$1 ORDER BY sm.occurred_at DESC LIMIT 12`, [companyId])
          : query<any>(`SELECT sm.reference AS ref,p.name AS product,sm.movement_type AS movement,sm.quantity::text AS quantity,
                               sm.occurred_at::date::text AS date
                          FROM stock_movements sm JOIN products p ON p.id=sm.product_id
                         WHERE sm.company_id=$1 ORDER BY sm.occurred_at DESC LIMIT 12`, [companyId]),
        canViewSensitive
          ? query<any>(`SELECT COUNT(DISTINCT p.id)::text AS products,
                               COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0)::text AS value,
                               COUNT(DISTINCT p.id) FILTER (WHERE COALESCE(ib.quantity_on_hand,0) <= p.reorder_level)::text AS low
                          FROM products p LEFT JOIN inventory_balances ib ON ib.product_id=p.id AND ib.company_id=p.company_id
                         WHERE p.company_id=$1 AND p.is_active`, [companyId])
          : query<any>(`SELECT COUNT(DISTINCT p.id)::text AS products,
                               COUNT(DISTINCT p.id) FILTER (WHERE COALESCE(stock.quantity,0) <= p.reorder_level)::text AS low
                          FROM products p
                          LEFT JOIN (SELECT product_id,SUM(quantity_on_hand) AS quantity FROM inventory_balances WHERE company_id=$1 GROUP BY product_id) stock ON stock.product_id=p.id
                         WHERE p.company_id=$1 AND p.is_active`, [companyId]),
      ]);
      return {
        title:"Inventory",
        description: canViewSensitive
          ? "Browse the demo stock catalogue, branch balances and synthetic stock movements."
          : "Browse the demo stock catalogue, branch balances and movements. Unit costs and stock valuation are hidden for this role.",
        stats: canViewSensitive ? [
          {label:"Active products",value:metrics.rows[0].products,hint:"Synthetic product catalogue"},
          {label:"Inventory value",value:money(metrics.rows[0].value),hint:"On-hand quantity × average cost"},
          {label:"Low stock lines",value:metrics.rows[0].low,hint:"At or below demo reorder level"},
          {label:"Movement sample",value:String(movement.rows.length),hint:"Recent stock movements"},
        ] : [
          {label:"Active products",value:metrics.rows[0].products,hint:"Synthetic product catalogue"},
          {label:"Low stock lines",value:metrics.rows[0].low,hint:"At or below demo reorder level"},
          {label:"Movement sample",value:String(movement.rows.length),hint:"Recent stock movements"},
        ],
        tables:[
          {title:"Stock by product and location",description:"On-hand balances in the isolated demo dataset",columns:canViewSensitive ? [
            {key:"sku",label:"SKU",emphasis:true},{key:"product",label:"Product"},{key:"category",label:"Category"},
            {key:"warehouse",label:"Warehouse"},{key:"branch",label:"Branch"},{key:"on_hand",label:"On hand",align:"right"},
            {key:"reorder_at",label:"Reorder at",align:"right"},{key:"unit_cost",label:"Unit cost",align:"right"},
            {key:"stock_value",label:"Stock value",align:"right"}
          ] : [
            {key:"sku",label:"SKU",emphasis:true},{key:"product",label:"Product"},{key:"category",label:"Category"},
            {key:"warehouse",label:"Warehouse"},{key:"branch",label:"Branch"},{key:"on_hand",label:"On hand",align:"right"},
            {key:"reorder_at",label:"Reorder at",align:"right"}
          ],rows:products.rows},
          {title:"Recent stock movements",description:"Read-only movement history",columns:canViewSensitive ? [
            {key:"ref",label:"Reference",emphasis:true},{key:"product",label:"Product"},{key:"movement",label:"Movement"},
            {key:"quantity",label:"Quantity",align:"right"},{key:"unit_cost",label:"Unit cost",align:"right"},{key:"date",label:"Date"}
          ] : [
            {key:"ref",label:"Reference",emphasis:true},{key:"product",label:"Product"},{key:"movement",label:"Movement"},
            {key:"quantity",label:"Quantity",align:"right"},{key:"date",label:"Date"}
          ],rows:movement.rows},
        ],
      };
    }
    case "procurement": {
      const [orders,bills,metrics] = await Promise.all([
        canViewSensitive
          ? query<any>(`SELECT po.order_number AS ref,s.name AS supplier,po.order_date::text AS date,po.status,po.total_amount::text AS total
                         FROM purchase_orders po JOIN suppliers s ON s.id=po.supplier_id
                        WHERE po.company_id=$1 ORDER BY po.order_date DESC`,[companyId])
          : query<any>(`SELECT po.order_number AS ref,s.name AS supplier,po.order_date::text AS date,po.status
                         FROM purchase_orders po JOIN suppliers s ON s.id=po.supplier_id
                        WHERE po.company_id=$1 ORDER BY po.order_date DESC`,[companyId]),
        canViewSensitive
          ? query<any>(`SELECT sb.bill_number AS ref,s.name AS supplier,sb.bill_date::text AS date,sb.due_date::text AS due,
                               sb.status,sb.total_amount::text AS total,sb.paid_amount::text AS paid
                          FROM supplier_bills sb JOIN suppliers s ON s.id=sb.supplier_id
                         WHERE sb.company_id=$1 ORDER BY sb.bill_date DESC`,[companyId])
          : query<any>(`SELECT sb.bill_number AS ref,s.name AS supplier,sb.bill_date::text AS date,sb.due_date::text AS due,sb.status
                          FROM supplier_bills sb JOIN suppliers s ON s.id=sb.supplier_id
                         WHERE sb.company_id=$1 ORDER BY sb.bill_date DESC`,[companyId]),
        canViewSensitive
          ? query<any>(`SELECT COUNT(*) FILTER (WHERE status IN ('draft','submitted','approved'))::text AS open_orders,
                               COALESCE(SUM(total_amount-paid_amount),0)::text AS due
                          FROM supplier_bills WHERE company_id=$1`,[companyId])
          : query<any>(`SELECT COUNT(*) FILTER (WHERE status IN ('draft','submitted','approved'))::text AS open_orders
                          FROM purchase_orders WHERE company_id=$1`,[companyId]),
      ]);
      return {
        title:"Procurement",
        description: canViewSensitive
          ? "Supplier purchase orders, incoming commitments and synthetic supplier bills."
          : "Browse supplier purchase orders and bill status. Procurement monetary values and supplier payment details are hidden for this role.",
        stats: canViewSensitive ? [
          {label:"Open purchase orders",value:metrics.rows[0].open_orders,hint:"Draft, submitted or approved"},
          {label:"Supplier bill balance",value:money(metrics.rows[0].due),hint:"Outstanding demo payables"},
          {label:"Purchase orders",value:String(orders.rows.length),hint:"Sampled order register"},
          {label:"Supplier bills",value:String(bills.rows.length),hint:"Sampled bill register"},
        ] : [
          {label:"Open purchase orders",value:metrics.rows[0].open_orders,hint:"Draft, submitted or approved"},
          {label:"Purchase orders",value:String(orders.rows.length),hint:"Sampled order register"},
          {label:"Supplier bills",value:String(bills.rows.length),hint:"Sampled bill register"},
        ],
        tables:[
          {title:"Purchase orders",description:"Synthetic procurement commitments",columns:canViewSensitive ? [
            {key:"ref",label:"PO number",emphasis:true},{key:"supplier",label:"Supplier"},{key:"date",label:"Order date"},
            {key:"total",label:"Total",align:"right"},{key:"status",label:"Status"}
          ] : [
            {key:"ref",label:"PO number",emphasis:true},{key:"supplier",label:"Supplier"},{key:"date",label:"Order date"},{key:"status",label:"Status"}
          ],rows:orders.rows},
          {title:"Supplier bills",description:"Synthetic supplier invoice register",columns:canViewSensitive ? [
            {key:"ref",label:"Bill",emphasis:true},{key:"supplier",label:"Supplier"},{key:"date",label:"Bill date"},
            {key:"due",label:"Due date"},{key:"total",label:"Total",align:"right"},{key:"paid",label:"Paid",align:"right"},{key:"status",label:"Status"}
          ] : [
            {key:"ref",label:"Bill",emphasis:true},{key:"supplier",label:"Supplier"},{key:"date",label:"Bill date"},
            {key:"due",label:"Due date"},{key:"status",label:"Status"}
          ],rows:bills.rows},
        ],
      };
    }
    case "finance": {
      const [ar,ap,metrics] = await Promise.all([
        canViewSensitive
          ? query<any>(`SELECT i.invoice_number AS ref,c.name AS counterparty,i.invoice_date::text AS date,
                               i.total_amount::text AS total,i.paid_amount::text AS settled,(i.total_amount-i.paid_amount)::text AS balance,i.status
                          FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
                         WHERE i.company_id=$1 AND i.status='posted' ORDER BY i.invoice_date DESC LIMIT 30`,[companyId])
          : query<any>(`SELECT i.invoice_number AS ref,c.name AS counterparty,i.invoice_date::text AS date,i.status
                          FROM customer_invoices i JOIN customers c ON c.id=i.customer_id
                         WHERE i.company_id=$1 AND i.status='posted' ORDER BY i.invoice_date DESC LIMIT 30`,[companyId]),
        canViewSensitive
          ? query<any>(`SELECT sb.bill_number AS ref,s.name AS counterparty,sb.bill_date::text AS date,
                               sb.total_amount::text AS total,sb.paid_amount::text AS settled,(sb.total_amount-sb.paid_amount)::text AS balance,sb.status
                          FROM supplier_bills sb JOIN suppliers s ON s.id=sb.supplier_id
                         WHERE sb.company_id=$1 AND sb.status='posted' ORDER BY sb.bill_date DESC LIMIT 30`,[companyId])
          : query<any>(`SELECT sb.bill_number AS ref,s.name AS counterparty,sb.bill_date::text AS date,sb.status
                          FROM supplier_bills sb JOIN suppliers s ON s.id=sb.supplier_id
                         WHERE sb.company_id=$1 AND sb.status='posted' ORDER BY sb.bill_date DESC LIMIT 30`,[companyId]),
        canViewSensitive
          ? query<any>(`SELECT (SELECT COALESCE(SUM(total_amount-paid_amount),0) FROM customer_invoices WHERE company_id=$1 AND status='posted')::text AS ar,
                               (SELECT COALESCE(SUM(total_amount-paid_amount),0) FROM supplier_bills WHERE company_id=$1 AND status='posted')::text AS ap,
                               (SELECT COUNT(*) FROM payroll_runs WHERE company_id=$1)::text AS payroll_runs`,[companyId])
          : query<any>(`SELECT (SELECT COUNT(*) FROM customer_invoices WHERE company_id=$1 AND status='posted')::text AS ar_docs,
                               (SELECT COUNT(*) FROM supplier_bills WHERE company_id=$1 AND status='posted')::text AS ap_docs`,[companyId]),
      ]);
      return {
        title:"Finance",
        description: canViewSensitive
          ? "Demo accounts receivable and payable ledgers with balances derived from synthetic posted documents."
          : "Browse finance document references and status. Invoice totals, settlements, receivable and payable balances are hidden for this role.",
        stats:canViewSensitive ? [
          {label:"Open receivables",value:money(metrics.rows[0].ar),hint:"Customer invoice balances"},
          {label:"Open payables",value:money(metrics.rows[0].ap),hint:"Supplier bill balances"},
          {label:"AR documents",value:String(ar.rows.length),hint:"Posted customer invoices"},
          {label:"AP documents",value:String(ap.rows.length),hint:"Posted supplier bills"},
        ] : [
          {label:"Customer invoice records",value:metrics.rows[0].ar_docs,hint:"Posted demo documents"},
          {label:"Supplier bill records",value:metrics.rows[0].ap_docs,hint:"Posted demo documents"},
        ],
        tables:[
          {title:"Accounts receivable",description:"Synthetic customer invoice register",columns:canViewSensitive ? [
            {key:"ref",label:"Invoice",emphasis:true},{key:"counterparty",label:"Customer"},{key:"date",label:"Date"},
            {key:"total",label:"Invoice total",align:"right"},{key:"settled",label:"Settled",align:"right"},{key:"balance",label:"Balance",align:"right"}
          ] : [
            {key:"ref",label:"Invoice",emphasis:true},{key:"counterparty",label:"Customer"},{key:"date",label:"Date"},{key:"status",label:"Status"}
          ],rows:ar.rows},
          {title:"Accounts payable",description:"Synthetic supplier bill register",columns:canViewSensitive ? [
            {key:"ref",label:"Bill",emphasis:true},{key:"counterparty",label:"Supplier"},{key:"date",label:"Date"},
            {key:"total",label:"Bill total",align:"right"},{key:"settled",label:"Settled",align:"right"},{key:"balance",label:"Balance",align:"right"}
          ] : [
            {key:"ref",label:"Bill",emphasis:true},{key:"counterparty",label:"Supplier"},{key:"date",label:"Date"},{key:"status",label:"Status"}
          ],rows:ap.rows},
          ...["journals", "bills", "invoices"].flatMap((key) =>
            getOvaDemoFixture(`finance.${key}`, canViewSensitive)?.tables ?? []
          ),
        ],
      };
    }
    case "people": {
      const [employees,payroll] = await Promise.all([
        canViewSensitive
          ? query<any>(`SELECT e.employee_number AS ref,concat(e.first_name,' ',e.last_name) AS employee,
                               e.department,e.position,b.name AS branch,e.status
                          FROM employees e LEFT JOIN branches b ON b.id=e.branch_id
                         WHERE e.company_id=$1 ORDER BY e.employee_number`,[companyId])
          : query<any>(`SELECT ('TEAM-' || LPAD(ROW_NUMBER() OVER (ORDER BY e.employee_number)::text,3,'0')) AS ref,
                               ('Team member ' || LPAD(ROW_NUMBER() OVER (ORDER BY e.employee_number)::text,2,'0')) AS employee,
                               e.department,e.position,b.name AS branch,e.status
                          FROM employees e LEFT JOIN branches b ON b.id=e.branch_id
                         WHERE e.company_id=$1 ORDER BY e.employee_number`,[companyId]),
        canViewSensitive
          ? query<any>(`SELECT period_start::text AS from,period_end::text AS to,status,employee_count::text AS employees,
                               gross_pay::text AS gross,net_pay::text AS net
                          FROM payroll_runs WHERE company_id=$1 ORDER BY period_start DESC`,[companyId])
          : Promise.resolve({rows:[] as any[]}),
      ]);
      const departments = new Set(employees.rows.map((row:any)=>row.department).filter(Boolean));
      return {
        title:"HR & Payroll",
        description:canViewSensitive
          ? "Synthetic employee directory and sample payroll summaries. Employee credentials and private HR settings are not exposed."
          : "A limited employee directory for the synthetic company. Names and personal HR records are anonymised; payroll values, payslips and HR administration are hidden for this role.",
        stats:[
          {label:"Active team",value:String(employees.rows.filter((r:any)=>r.status==="active").length),hint:"Synthetic employee directory"},
          {label:"Departments",value:String(departments.size),hint:"Across the sample company"},
          {label:"Branches",value:"3",hint:"Lae · Port Moresby · Goroka"},
          ...(canViewSensitive ? [{label:"Payroll periods",value:String(payroll.rows.length),hint:"Aggregate demo payroll"}] : []),
        ],
        tables:[
          {title:"Demo employee directory",description:"Fictional people records for workspace testing",columns:[
            {key:"ref",label:"Employee",emphasis:true},{key:"employee",label:"Name"},{key:"department",label:"Department"},
            {key:"position",label:"Position"},{key:"branch",label:"Branch"},{key:"status",label:"Status"}
          ],rows:employees.rows},
          ...(canViewSensitive ? [{title:"Sample payroll periods",description:"Aggregate synthetic payroll figures only",columns:[
            {key:"from",label:"Period from"},{key:"to",label:"Period to"},{key:"employees",label:"Employees",align:"right"},
            {key:"gross",label:"Gross pay",align:"right"},{key:"net",label:"Net pay",align:"right"},{key:"status",label:"Status"}
          ],rows:payroll.rows}] : []),
        ],
      };
    }
    case "customers": {
      const rows = canViewSensitive
        ? await query<any>(`SELECT c.code,c.name,c.status,COUNT(i.id)::text AS invoices,
                                   COALESCE(SUM(i.total_amount-i.paid_amount),0)::text AS balance
                              FROM customers c LEFT JOIN customer_invoices i ON i.customer_id=c.id AND i.status='posted'
                             WHERE c.company_id=$1 GROUP BY c.id,c.code,c.name,c.status ORDER BY c.name`, [companyId])
        : await query<any>(`SELECT c.code,c.name,c.status,COUNT(i.id)::text AS invoices
                              FROM customers c LEFT JOIN customer_invoices i ON i.customer_id=c.id AND i.status='posted'
                             WHERE c.company_id=$1 GROUP BY c.id,c.code,c.name,c.status ORDER BY c.name`, [companyId]);
      return {
        title:"Customers",
        description:canViewSensitive
          ? "Synthetic customer directory with linked demo invoice counts and balances. Contact details and private settings are intentionally omitted."
          : "Browse the synthetic customer directory and document counts. Customer contact details and account balances are hidden for this role.",
        stats:[
          {label:"Customer records",value:String(rows.rows.length),hint:"Fictional demo customers"},
          {label:"With invoices",value:String(rows.rows.filter((r:any)=>number(r.invoices)>0).length),hint:"Linked synthetic documents"},
          ...(canViewSensitive ? [{label:"Open balances",value:money(rows.rows.reduce((sum:number,r:any)=>sum+number(r.balance),0)),hint:"Demo accounts receivable"}] : []),
        ],
        tables:[{title:"Customer directory",description:"Public-safe fields from the test tenant",columns:canViewSensitive ? [
          {key:"code",label:"Customer code",emphasis:true},{key:"name",label:"Customer"},{key:"invoices",label:"Invoices",align:"right"},
          {key:"balance",label:"Open balance",align:"right"},{key:"status",label:"Status"}
        ] : [
          {key:"code",label:"Customer code",emphasis:true},{key:"name",label:"Customer"},{key:"invoices",label:"Invoices",align:"right"},{key:"status",label:"Status"}
        ],rows:rows.rows}],
      };
    }
    case "suppliers": {
      const rows = canViewSensitive
        ? await query<any>(`SELECT s.code,s.name,s.status,COUNT(sb.id)::text AS bills,
                                   COALESCE(SUM(sb.total_amount-sb.paid_amount),0)::text AS balance
                              FROM suppliers s LEFT JOIN supplier_bills sb ON sb.supplier_id=s.id AND sb.status='posted'
                             WHERE s.company_id=$1 GROUP BY s.id,s.code,s.name,s.status ORDER BY s.name`, [companyId])
        : await query<any>(`SELECT s.code,s.name,s.status,COUNT(sb.id)::text AS bills
                              FROM suppliers s LEFT JOIN supplier_bills sb ON sb.supplier_id=s.id AND sb.status='posted'
                             WHERE s.company_id=$1 GROUP BY s.id,s.code,s.name,s.status ORDER BY s.name`, [companyId]);
      return {
        title:"Suppliers",
        description:canViewSensitive
          ? "Synthetic supplier directory with linked demo bill totals. Bank details, contacts and payment settings are not exposed."
          : "Browse synthetic supplier records and linked bill counts. Supplier contacts, bank information, payment settings and balances are hidden for this role.",
        stats:[
          {label:"Supplier records",value:String(rows.rows.length),hint:"Fictional demo suppliers"},
          {label:"With bills",value:String(rows.rows.filter((r:any)=>number(r.bills)>0).length),hint:"Linked synthetic documents"},
          ...(canViewSensitive ? [{label:"Open balances",value:money(rows.rows.reduce((sum:number,r:any)=>sum+number(r.balance),0)),hint:"Demo accounts payable"}] : []),
        ],
        tables:[{title:"Supplier directory",description:"Safe synthetic supplier fields",columns:canViewSensitive ? [
          {key:"code",label:"Supplier code",emphasis:true},{key:"name",label:"Supplier"},{key:"bills",label:"Bills",align:"right"},
          {key:"balance",label:"Open balance",align:"right"},{key:"status",label:"Status"}
        ] : [
          {key:"code",label:"Supplier code",emphasis:true},{key:"name",label:"Supplier"},{key:"bills",label:"Bills",align:"right"},{key:"status",label:"Status"}
        ],rows:rows.rows}],
      };
    }
    case "warehouses": {
      const rows = canViewSensitive
        ? await query<any>(`SELECT w.code,w.name AS warehouse,b.name AS branch,w.location,
                                   COUNT(DISTINCT ib.product_id)::text AS product_lines,
                                   COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0)::text AS stock_value
                              FROM warehouses w LEFT JOIN branches b ON b.id=w.branch_id
                              LEFT JOIN inventory_balances ib ON ib.warehouse_id=w.id AND ib.company_id=w.company_id
                             WHERE w.company_id=$1 AND w.is_active
                             GROUP BY w.id,w.code,w.name,b.name,w.location ORDER BY w.name`, [companyId])
        : await query<any>(`SELECT w.code,w.name AS warehouse,b.name AS branch,w.location,
                                   COUNT(DISTINCT ib.product_id)::text AS product_lines
                              FROM warehouses w LEFT JOIN branches b ON b.id=w.branch_id
                              LEFT JOIN inventory_balances ib ON ib.warehouse_id=w.id AND ib.company_id=w.company_id
                             WHERE w.company_id=$1 AND w.is_active
                             GROUP BY w.id,w.code,w.name,b.name,w.location ORDER BY w.name`, [companyId]);
      return {
        title:"Warehouses",
        description:canViewSensitive
          ? "Sample warehouse directory and branch stock valuation for the synthetic company."
          : "Browse warehouse locations, branches and product-line counts. Stock valuation and unit-cost information are hidden for this role.",
        stats:[
          {label:"Active warehouses",value:String(rows.rows.length),hint:"Across demo branches"},
          ...(canViewSensitive ? [{label:"Total stock value",value:money(rows.rows.reduce((sum:number,r:any)=>sum+number(r.stock_value),0)),hint:"Synthetic valuation"}] : []),
          {label:"Branches served",value:String(new Set(rows.rows.map((r:any)=>r.branch)).size),hint:"Sample locations"},
        ],
        tables:[{title:"Warehouse locations",description:"Warehouse and stock summary",columns:canViewSensitive ? [
          {key:"code",label:"Code",emphasis:true},{key:"warehouse",label:"Warehouse"},{key:"branch",label:"Branch"},
          {key:"location",label:"Location"},{key:"product_lines",label:"Product lines",align:"right"},{key:"stock_value",label:"Stock value",align:"right"}
        ] : [
          {key:"code",label:"Code",emphasis:true},{key:"warehouse",label:"Warehouse"},{key:"branch",label:"Branch"},
          {key:"location",label:"Location"},{key:"product_lines",label:"Product lines",align:"right"}
        ],rows:rows.rows}],
      };
    }
    case "reports": {
      if (canViewSensitive) {
        const [overview,trend,branchData,events] = await Promise.all([
          query<any>(`SELECT
            (SELECT COUNT(*) FROM customer_invoices WHERE company_id=$1 AND status='posted')::text AS invoices,
            (SELECT COUNT(*) FROM sales_orders WHERE company_id=$1)::text AS sales_orders,
            (SELECT COUNT(*) FROM products WHERE company_id=$1 AND is_active)::text AS products,
            (SELECT COUNT(*) FROM employees WHERE company_id=$1 AND status='active')::text AS employees,
            (SELECT COALESCE(SUM(quantity_on_hand*average_unit_cost),0) FROM inventory_balances WHERE company_id=$1)::text AS stock_value`,[companyId]),
          query<any>(`SELECT TO_CHAR(m.month_start,'Mon YYYY') AS period,COALESCE(SUM(i.total_amount),0)::text AS revenue
                         FROM generate_series(date_trunc('month',CURRENT_DATE)-interval '5 months',date_trunc('month',CURRENT_DATE),interval '1 month') AS m(month_start)
                         LEFT JOIN customer_invoices i ON i.company_id=$1 AND i.status='posted' AND date_trunc('month',i.invoice_date)=m.month_start
                        GROUP BY m.month_start ORDER BY m.month_start`,[companyId]),
          query<any>(`SELECT b.name AS branch,b.province,
                            (SELECT COUNT(*) FROM employees e WHERE e.company_id=b.company_id AND e.branch_id=b.id AND e.status='active')::text AS employees,
                            (SELECT COALESCE(SUM(ib.quantity_on_hand*ib.average_unit_cost),0) FROM inventory_balances ib WHERE ib.company_id=b.company_id AND ib.branch_id=b.id)::text AS stock_value
                         FROM branches b WHERE b.company_id=$1 AND b.is_active ORDER BY b.name`,[companyId]),
          query<any>(`SELECT a.title,a.detail,a.occurred_at::date::text AS date,b.name AS branch
                         FROM activity_events a LEFT JOIN branches b ON b.id=a.branch_id
                        WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 12`,[companyId]),
        ]);
        return {
          title:"Reports",
          description:"Operational snapshots generated from the synthetic demo ERP tables. Charts and totals are informational and cannot be exported from or posted to a live ledger.",
          stats:[
            {label:"Posted invoices",value:overview.rows[0].invoices,hint:"Demo financial documents"},
            {label:"Sales orders",value:overview.rows[0].sales_orders,hint:"Synthetic sales register"},
            {label:"Active products",value:overview.rows[0].products,hint:"Demo inventory"},
            {label:"Inventory value",value:money(overview.rows[0].stock_value),hint:"Read-only stock valuation"},
          ],
          tables:[
            {title:"Monthly revenue",description:"Six-month sample invoice trend",columns:[
              {key:"period",label:"Period",emphasis:true},{key:"revenue",label:"Posted invoice revenue",align:"right"}
            ],rows:trend.rows},
            {title:"Branch operations",description:"Synthetic employee and inventory summary",columns:[
              {key:"branch",label:"Branch",emphasis:true},{key:"province",label:"Province"},{key:"employees",label:"Employees",align:"right"},{key:"stock_value",label:"Stock value",align:"right"}
            ],rows:branchData.rows},
            {title:"Recent activity",description:"Sample operational activity log",columns:[
              {key:"date",label:"Date"},{key:"title",label:"Event",emphasis:true},{key:"detail",label:"Details"},{key:"branch",label:"Branch"}
            ],rows:events.rows},
          ],
        };
      }

      const [overview,trend,branchData,events] = await Promise.all([
        query<any>(`SELECT
          (SELECT COUNT(*) FROM customer_invoices WHERE company_id=$1 AND status='posted')::text AS invoices,
          (SELECT COUNT(*) FROM sales_orders WHERE company_id=$1)::text AS sales_orders,
          (SELECT COUNT(*) FROM products WHERE company_id=$1 AND is_active)::text AS products,
          (SELECT COUNT(*) FROM employees WHERE company_id=$1 AND status='active')::text AS employees`,[companyId]),
        query<any>(`SELECT TO_CHAR(m.month_start,'Mon YYYY') AS period,COUNT(i.id)::text AS documents
                       FROM generate_series(date_trunc('month',CURRENT_DATE)-interval '5 months',date_trunc('month',CURRENT_DATE),interval '1 month') AS m(month_start)
                       LEFT JOIN customer_invoices i ON i.company_id=$1 AND i.status='posted' AND date_trunc('month',i.invoice_date)=m.month_start
                      GROUP BY m.month_start ORDER BY m.month_start`,[companyId]),
        query<any>(`SELECT b.name AS branch,b.province,
                          (SELECT COUNT(*) FROM employees e WHERE e.company_id=b.company_id AND e.branch_id=b.id AND e.status='active')::text AS employees
                     FROM branches b WHERE b.company_id=$1 AND b.is_active ORDER BY b.name`,[companyId]),
        query<any>(`SELECT a.title,a.occurred_at::date::text AS date,b.name AS branch
                     FROM activity_events a LEFT JOIN branches b ON b.id=a.branch_id
                    WHERE a.company_id=$1 ORDER BY a.occurred_at DESC LIMIT 12`,[companyId]),
      ]);
      return {
        title:"Reports",
        description:"Operational reporting for the synthetic company. Monetary charts, payroll information, employee names and financial balances are hidden for this role.",
        stats:[
          {label:"Posted invoice records",value:overview.rows[0].invoices,hint:"Document count only"},
          {label:"Sales orders",value:overview.rows[0].sales_orders,hint:"Synthetic sales register"},
          {label:"Active products",value:overview.rows[0].products,hint:"Demo inventory"},
          {label:"Active employees",value:overview.rows[0].employees,hint:"Company headcount"},
        ],
        tables:[
          {title:"Monthly document activity",description:"Number of posted invoice documents by month, not monetary value",columns:[
            {key:"period",label:"Period",emphasis:true},{key:"documents",label:"Posted documents",align:"right"}
          ],rows:trend.rows},
          {title:"Branch operations",description:"Synthetic employee headcount by branch",columns:[
            {key:"branch",label:"Branch",emphasis:true},{key:"province",label:"Province"},{key:"employees",label:"Employees",align:"right"}
          ],rows:branchData.rows},
          {title:"Recent activity",description:"Operational event titles and dates",columns:[
            {key:"date",label:"Date"},{key:"title",label:"Event",emphasis:true},{key:"branch",label:"Branch"}
          ],rows:events.rows},
        ],
      };
    }
  }
}
