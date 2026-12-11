/**
 * Synthetic, read-only view fixtures for OVA submodules whose transactional
 * source tables are intentionally not replicated into the central platform DB.
 * These records describe the OVA screens and their workflow fields only.
 * They are never used for licensing, payments, permissions or live ERP data.
 */
export type OvaDemoColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
  emphasis?: boolean;
  sensitive?: boolean;
};

export type OvaDemoFixture = {
  title: string;
  description: string;
  stats: { label: string; value: string; hint?: string; sensitive?: boolean }[];
  tables: {
    title: string;
    description: string;
    columns: OvaDemoColumn[];
    rows: Record<string, string | number | null>[];
  }[];
};

const column = (key: string, label: string, extra: Partial<OvaDemoColumn> = {}): OvaDemoColumn => ({ key, label, ...extra });

export const OVA_DEMO_FIXTURES: Record<string, OvaDemoFixture> = {
  "inventory.counts": {
    title: "Stock counts & adjustments",
    description: "Read-only examples of the OVA stock-count workflow: count sheets, blind counts, variance review and independently approved adjustments.",
    stats: [
      { label: "Count sheets", value: "3", hint: "Synthetic cycle-count examples" },
      { label: "Awaiting review", value: "1", hint: "Variance approval queue" },
      { label: "Posted adjustments", value: "2", hint: "Sample completed workflow" },
    ],
    tables: [{
      title: "Stock-count register",
      description: "Count status and reconciliation evidence. No stock adjustment can be posted from this hosted preview.",
      columns: [column("reference", "Count reference", { emphasis: true }), column("warehouse", "Warehouse"), column("scope", "Count scope"), column("count_date", "Count date"), column("variance_lines", "Variance lines", { align: "right" }), column("status", "Status"), column("approval", "Approval")],
      rows: [
        { reference: "SC-2026-041", warehouse: "Lae Main", scope: "Aisle A · fast movers", count_date: "2026-12-09", variance_lines: 2, status: "Pending", approval: "Warehouse HOD" },
        { reference: "SC-2026-040", warehouse: "Port Moresby", scope: "Full warehouse", count_date: "2026-12-07", variance_lines: 0, status: "Reconciled", approval: "Not required" },
        { reference: "SC-2026-039", warehouse: "Goroka", scope: "Cold storage", count_date: "2026-12-05", variance_lines: 1, status: "Posted", approval: "Approved" },
      ],
    }],
  },
  "inventory.replenishment": {
    title: "Replenishment",
    description: "Read-only reorder-level and replenishment suggestions, aligned with OVA product thresholds and warehouse demand.",
    stats: [
      { label: "Reorder rules", value: "18", hint: "Synthetic product-location rules" },
      { label: "Below minimum", value: "4", hint: "Sample stock exceptions" },
      { label: "Suggestions", value: "6", hint: "Not submitted to procurement" },
    ],
    tables: [{
      title: "Replenishment suggestions",
      description: "Suggested quantities are informational; no purchase order is created.",
      columns: [column("sku", "SKU", { emphasis: true }), column("product", "Product"), column("warehouse", "Warehouse"), column("on_hand", "On hand", { align: "right" }), column("reorder_at", "Reorder at", { align: "right" }), column("suggested", "Suggested qty", { align: "right" }), column("source", "Rule source"), column("status", "Status")],
      rows: [
        { sku: "GEN-014", product: "General purpose cable", warehouse: "Lae Main", on_hand: 8, reorder_at: 20, suggested: 24, source: "Minimum / maximum", status: "Suggested" },
        { sku: "SAF-008", product: "Safety gloves", warehouse: "Port Moresby", on_hand: 5, reorder_at: 15, suggested: 20, source: "Minimum / maximum", status: "Suggested" },
        { sku: "ELC-031", product: "LED work lamp", warehouse: "Goroka", on_hand: 2, reorder_at: 10, suggested: 12, source: "Manual reorder rule", status: "Below minimum" },
      ],
    }],
  },
  "inventory.bins": {
    title: "Warehouse bins & quarantine",
    description: "Read-only bin locations, put-away references and quarantine cases. The hosted preview never changes a warehouse balance.",
    stats: [
      { label: "Active bins", value: "42", hint: "Synthetic warehouse locations" },
      { label: "Quarantine cases", value: "2", hint: "Quality/condition holds" },
      { label: "Awaiting disposition", value: "1", hint: "Warehouse review" },
    ],
    tables: [{
      title: "Bin and quarantine register",
      description: "Shows bin location, product occupancy and stock-hold status.",
      columns: [column("bin", "Bin", { emphasis: true }), column("warehouse", "Warehouse"), column("zone", "Zone"), column("sku", "SKU"), column("quantity", "Quantity", { align: "right" }), column("quarantine", "Quarantine ref"), column("status", "Status")],
      rows: [
        { bin: "A-01-02", warehouse: "Lae Main", zone: "A · Picking", sku: "GEN-014", quantity: 8, quarantine: "—", status: "Available" },
        { bin: "Q-01-01", warehouse: "Lae Main", zone: "Q · Hold", sku: "ELC-031", quantity: 2, quarantine: "QTN-2026-006", status: "Quarantined" },
        { bin: "B-04-03", warehouse: "Port Moresby", zone: "B · Bulk", sku: "SAF-008", quantity: 5, quarantine: "—", status: "Available" },
      ],
    }],
  },
  "inventory.transfers": {
    title: "Transfer reconciliation",
    description: "Read-only inter-warehouse dispatch/receipt matching with quantity variance and receiving evidence.",
    stats: [
      { label: "Transfers", value: "5", hint: "Synthetic transfer register" },
      { label: "In transit", value: "1", hint: "Awaiting destination receipt" },
      { label: "Variance cases", value: "1", hint: "Requires reconciliation" },
    ],
    tables: [{
      title: "Warehouse transfers",
      description: "Dispatch and receipt are separate events in the OVA. This view cannot confirm or post a transfer.",
      columns: [column("reference", "Transfer", { emphasis: true }), column("from", "From"), column("to", "To"), column("dispatched", "Dispatched", { align: "right" }), column("received", "Received", { align: "right" }), column("variance", "Variance", { align: "right" }), column("status", "Status")],
      rows: [
        { reference: "TRF-2026-015", from: "Lae Main", to: "Goroka", dispatched: 30, received: 30, variance: 0, status: "Reconciled" },
        { reference: "TRF-2026-014", from: "Lae Main", to: "Port Moresby", dispatched: 18, received: 17, variance: -1, status: "Variance review" },
        { reference: "TRF-2026-013", from: "Goroka", to: "Lae Main", dispatched: 12, received: 0, variance: -12, status: "In transit" },
      ],
    }],
  },
  "procurement.matching": {
    title: "Supplier invoice matching",
    description: "Read-only three-way-match examples comparing purchase orders, goods receipts and supplier invoices before finance approval.",
    stats: [
      { label: "Matches reviewed", value: "12", hint: "Synthetic matching cases" },
      { label: "Exceptions", value: "2", hint: "Quantity or price variance" },
      { label: "Awaiting approval", value: "1", hint: "Independent finance check" },
    ],
    tables: [{
      title: "Invoice matching register",
      description: "A match is not posted or approved by viewing this demonstration.",
      columns: [column("bill", "Supplier bill", { emphasis: true }), column("purchase_order", "Purchase order"), column("receipt", "Goods receipt"), column("supplier", "Supplier"), column("quantity_check", "Quantity check"), column("price_check", "Price check"), column("status", "Match status")],
      rows: [
        { bill: "BILL-2026-118", purchase_order: "PO-2026-094", receipt: "GRN-2026-081", supplier: "Highlands Industrial", quantity_check: "Matched", price_check: "Matched", status: "Matched" },
        { bill: "BILL-2026-117", purchase_order: "PO-2026-092", receipt: "GRN-2026-079", supplier: "Coastal Supplies", quantity_check: "Short receipt", price_check: "Matched", status: "Exception" },
        { bill: "BILL-2026-116", purchase_order: "PO-2026-091", receipt: "GRN-2026-078", supplier: "National Electrical", quantity_check: "Matched", price_check: "Price variance", status: "Awaiting review" },
      ],
    }],
  },
  "procurement.imports": {
    title: "Import assessments",
    description: "Read-only landed-cost and import-assessment examples, including freight, duty, import GST and allocation to received stock.",
    stats: [
      { label: "Assessments", value: "4", hint: "Synthetic import records" },
      { label: "Pending documents", value: "1", hint: "Clearance evidence incomplete" },
      { label: "Allocated to stock", value: "3", hint: "Example completed allocations" },
    ],
    tables: [{
      title: "Import assessments",
      description: "All amounts are fictional PGK examples, not customs, IRC or actual supplier liability figures.",
      columns: [column("reference", "Assessment", { emphasis: true }), column("supplier", "Supplier"), column("currency", "Invoice ccy"), column("invoice_value", "Invoice value", { align: "right", sensitive: true }), column("freight", "Freight", { align: "right", sensitive: true }), column("duty", "Import duty", { align: "right", sensitive: true }), column("import_gst", "Import GST", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { reference: "IMP-2026-012", supplier: "National Electrical", currency: "USD", invoice_value: "18,400.00", freight: "2,200.00", duty: "1,104.00", import_gst: "2,134.40", status: "Allocated" },
        { reference: "IMP-2026-011", supplier: "Pacific Equipment", currency: "AUD", invoice_value: "9,850.00", freight: "940.00", duty: "591.00", import_gst: "1,138.10", status: "Documents pending" },
      ],
    }],
  },
  "procurement.returns": {
    title: "Supplier stock returns",
    description: "Read-only return-to-supplier examples linked to source purchase receipts, supplier credit advice and inventory reversal status.",
    stats: [
      { label: "Return cases", value: "3", hint: "Synthetic supplier returns" },
      { label: "Awaiting dispatch", value: "1", hint: "Warehouse handover outstanding" },
      { label: "Credit expected", value: "2", hint: "Supplier credit follow-up" },
    ],
    tables: [{
      title: "Supplier return register",
      description: "Return status is illustrative and does not move OVA stock or create a supplier credit note.",
      columns: [column("reference", "Return", { emphasis: true }), column("supplier", "Supplier"), column("source_bill", "Source bill"), column("reason", "Reason"), column("quantity", "Quantity", { align: "right" }), column("credit_reference", "Credit reference"), column("status", "Status")],
      rows: [
        { reference: "SR-2026-009", supplier: "Highlands Industrial", source_bill: "BILL-2026-099", reason: "Damaged on receipt", quantity: 2, credit_reference: "SCN-2026-014", status: "Credit received" },
        { reference: "SR-2026-008", supplier: "Coastal Supplies", source_bill: "BILL-2026-096", reason: "Incorrect specification", quantity: 1, credit_reference: "Pending", status: "Awaiting dispatch" },
      ],
    }],
  },
  "sales.pricing": {
    title: "Customer price lists",
    description: "Read-only price-list examples showing customer tiers, effective periods and controlled overrides.",
    stats: [
      { label: "Active price lists", value: "4", hint: "Synthetic customer price groups" },
      { label: "Pending approvals", value: "1", hint: "Price change review" },
      { label: "Overrides", value: "Controlled", hint: "Permission-protected in OVA" },
    ],
    tables: [{
      title: "Customer price-list lines",
      description: "No customer price or sales transaction is altered by this Web preview.",
      columns: [column("list", "Price list", { emphasis: true }), column("customer_group", "Customer group"), column("sku", "SKU"), column("product", "Product"), column("unit_price", "Unit price", { align: "right", sensitive: true }), column("currency", "Currency"), column("effective", "Effective period"), column("status", "Status")],
      rows: [
        { list: "TRADE-STD", customer_group: "Trade", sku: "GEN-014", product: "General purpose cable", unit_price: "82.50", currency: "PGK", effective: "01 Dec 2026 – open", status: "Approved" },
        { list: "RETAIL-01", customer_group: "Retail", sku: "SAF-008", product: "Safety gloves", unit_price: "24.90", currency: "PGK", effective: "01 Dec 2026 – open", status: "Approved" },
        { list: "PROJECT-02", customer_group: "Project", sku: "ELC-031", product: "LED work lamp", unit_price: "145.00", currency: "PGK", effective: "Pending", status: "Awaiting approval" },
      ],
    }],
  },
  "sales.pos": {
    title: "Point of Sale",
    description: "Read-only till-session and tender summaries reflecting OVA POS, EFTPOS, void, refund and shift reconciliation workflows.",
    stats: [
      { label: "Till sessions", value: "8", hint: "Synthetic shift records" },
      { label: "Unreconciled sessions", value: "1", hint: "Cash-up review" },
      { label: "EFTPOS reversals", value: "1", hint: "Sample reversal case" },
    ],
    tables: [{
      title: "Till session summary",
      description: "Fictional examples only; no card details, authorisation calls, EFTPOS messages or settlements are processed.",
      columns: [column("session", "Session", { emphasis: true }), column("branch", "Branch"), column("terminal", "Terminal"), column("opened", "Opened"), column("cashier", "Cashier"), column("cash_total", "Cash total", { align: "right", sensitive: true }), column("eftpos_total", "EFTPOS total", { align: "right", sensitive: true }), column("variance", "Variance", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { session: "TILL-LAE-0611-02", branch: "Lae Main", terminal: "POS-02", opened: "11 Dec 2026 08:00", cashier: "Demo cashier 02", cash_total: "1,240.00", eftpos_total: "2,180.00", variance: "0.00", status: "Reconciled" },
        { session: "TILL-POM-0611-01", branch: "Port Moresby", terminal: "POS-01", opened: "11 Dec 2026 08:15", cashier: "Demo cashier 01", cash_total: "860.00", eftpos_total: "1,030.00", variance: "-15.00", status: "Review required" },
      ],
    }],
  },
  "sales.returns": {
    title: "Customer sales returns",
    description: "Read-only returns, disposition and refund status aligned with the OVA sales return workflow.",
    stats: [
      { label: "Return cases", value: "5", hint: "Synthetic customer returns" },
      { label: "Awaiting inspection", value: "1", hint: "Warehouse disposition" },
      { label: "Refund reviews", value: "1", hint: "Finance control" },
    ],
    tables: [{
      title: "Customer return register",
      description: "No stock receipt, credit note or refund is created by this view.",
      columns: [column("reference", "Return", { emphasis: true }), column("invoice", "Source invoice"), column("customer", "Customer"), column("date", "Return date"), column("reason", "Reason"), column("quantity", "Units", { align: "right" }), column("disposition", "Disposition"), column("status", "Status")],
      rows: [
        { reference: "CR-2026-018", invoice: "INV-2026-402", customer: "Kumul Retail", date: "2026-12-09", reason: "Damaged item", quantity: 1, disposition: "Quarantine", status: "Inspection pending" },
        { reference: "CR-2026-017", invoice: "INV-2026-397", customer: "Highlands Projects", date: "2026-12-06", reason: "Incorrect item", quantity: 2, disposition: "Restock", status: "Credit approved" },
      ],
    }],
  },
  "sales.delivery": {
    title: "Delivery runs",
    description: "Read-only route execution and proof-of-delivery summary aligned with OVA dispatch, stops, arrival and variance capture.",
    stats: [
      { label: "Delivery runs", value: "4", hint: "Synthetic daily route plans" },
      { label: "Completed stops", value: "21", hint: "Sample delivery execution" },
      { label: "Exceptions", value: "2", hint: "Proof or quantity review" },
    ],
    tables: [{
      title: "Delivery run register",
      description: "Driver, vehicle, stop and delivery status examples. No dispatch or POD is submitted.",
      columns: [column("run", "Run", { emphasis: true }), column("date", "Date"), column("branch", "Origin"), column("driver", "Driver"), column("vehicle", "Vehicle"), column("stops", "Stops", { align: "right" }), column("completed", "Completed", { align: "right" }), column("exceptions", "Exceptions", { align: "right" }), column("status", "Status")],
      rows: [
        { run: "DR-2026-031", date: "2026-12-11", branch: "Lae Main", driver: "Demo driver 01", vehicle: "TRK-02", stops: 8, completed: 8, exceptions: 0, status: "Completed" },
        { run: "DR-2026-030", date: "2026-12-11", branch: "Port Moresby", driver: "Demo driver 02", vehicle: "VAN-04", stops: 7, completed: 6, exceptions: 1, status: "In progress" },
      ],
    }],
  },
  "hr.leave": {
    title: "Leave management",
    description: "Read-only leave applications showing balances, review status and approval ownership. No leave request or decision can be submitted.",
    stats: [
      { label: "Applications", value: "9", hint: "Synthetic leave records" },
      { label: "Pending review", value: "2", hint: "HR approval queue" },
      { label: "Approved", value: "6", hint: "Sample workflow status" },
    ],
    tables: [{
      title: "Leave application register",
      description: "Employee references are synthetic. The customer OVA is authoritative for leave balances and entitlements.",
      columns: [column("reference", "Application", { emphasis: true }), column("employee", "Employee ref"), column("leave_type", "Leave type"), column("from", "From"), column("to", "To"), column("days", "Days", { align: "right" }), column("approver", "Approver role"), column("status", "Status")],
      rows: [
        { reference: "LV-2026-029", employee: "DEMO-EMP-012", leave_type: "Annual", from: "2026-12-16", to: "2026-12-18", days: 3, approver: "HR HOD", status: "Pending" },
        { reference: "LV-2026-028", employee: "DEMO-EMP-006", leave_type: "Sick", from: "2026-12-08", to: "2026-12-09", days: 2, approver: "HR HOD", status: "Approved" },
      ],
    }],
  },
  "hr.attendance": {
    title: "Attendance",
    description: "Read-only attendance examples with clock-in/out, hours and exception status. No biometric device or live attendance system is connected.",
    stats: [
      { label: "Attendance rows", value: "46", hint: "Synthetic daily entries" },
      { label: "Exceptions", value: "3", hint: "Missing punch or late arrival" },
      { label: "Unreviewed", value: "1", hint: "Manager review" },
    ],
    tables: [{
      title: "Attendance register",
      description: "All staff references and time values are synthetic.",
      columns: [column("date", "Date"), column("employee", "Employee ref", { emphasis: true }), column("branch", "Branch"), column("clock_in", "Clock in"), column("clock_out", "Clock out"), column("hours", "Hours", { align: "right" }), column("exception", "Exception"), column("status", "Status")],
      rows: [
        { date: "2026-12-11", employee: "DEMO-EMP-012", branch: "Lae Main", clock_in: "08:02", clock_out: "17:01", hours: "8.98", exception: "—", status: "Complete" },
        { date: "2026-12-11", employee: "DEMO-EMP-006", branch: "Port Moresby", clock_in: "08:24", clock_out: "—", hours: "—", exception: "Missing clock-out", status: "Review" },
      ],
    }],
  },
  "payroll.payslips": {
    title: "Payslips",
    description: "Read-only payslip register with employee references and issue status. Individual salary, PAYE, superannuation and bank details are never shown in this synthetic preview.",
    stats: [
      { label: "Payslip records", value: "24", hint: "Synthetic payroll periods" },
      { label: "Issued", value: "22", hint: "Sample publication status" },
      { label: "Held", value: "2", hint: "Awaiting authorised release" },
    ],
    tables: [{
      title: "Payslip issue register",
      description: "No downloadable employee payslip or personal payroll data is available here.",
      columns: [column("reference", "Payslip", { emphasis: true }), column("employee", "Employee ref"), column("period", "Pay period"), column("pay_date", "Payment date"), column("issued_at", "Issued at"), column("status", "Status")],
      rows: [
        { reference: "PS-2026-024-012", employee: "DEMO-EMP-012", period: "01–15 Dec 2026", pay_date: "2026-12-16", issued_at: "2026-12-15", status: "Issued" },
        { reference: "PS-2026-024-006", employee: "DEMO-EMP-006", period: "01–15 Dec 2026", pay_date: "2026-12-16", issued_at: "—", status: "Held" },
      ],
    }],
  },
  "finance.bills": {
    title: "Supplier bills",
    description: "Read-only supplier invoice register and control totals within the shared OVA Finance workspace.",
    stats: [
      { label: "Supplier bills", value: "28", hint: "Synthetic AP documents" },
      { label: "Awaiting matching", value: "2", hint: "Procurement three-way match" },
      { label: "Open payables", value: "PGK 0.00", hint: "Fictional demonstration value", sensitive: true },
    ],
    tables: [{
      title: "Supplier bill register",
      description: "Fictional bill data; matching, approval and payment happen in the customer OVA.",
      columns: [column("bill", "Bill", { emphasis: true }), column("supplier", "Supplier"), column("bill_date", "Bill date"), column("due_date", "Due date"), column("total", "Total", { align: "right", sensitive: true }), column("paid", "Paid", { align: "right", sensitive: true }), column("balance", "Balance", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { bill: "BILL-2026-118", supplier: "Highlands Industrial", bill_date: "2026-12-10", due_date: "2027-01-09", total: "4,250.00", paid: "0.00", balance: "4,250.00", status: "Posted" },
        { bill: "BILL-2026-117", supplier: "Coastal Supplies", bill_date: "2026-12-08", due_date: "2027-01-07", total: "2,180.00", paid: "2,180.00", balance: "0.00", status: "Paid" },
      ],
    }],
  },
  "finance.invoices": {
    title: "Customer invoices",
    description: "Read-only customer sales invoice register within the shared OVA Finance workspace.",
    stats: [
      { label: "Customer invoices", value: "46", hint: "Synthetic AR documents" },
      { label: "Overdue", value: "3", hint: "Sample collection workload" },
      { label: "Open receivables", value: "PGK 0.00", hint: "Fictional demonstration value", sensitive: true },
    ],
    tables: [{
      title: "Customer invoice register",
      description: "Fictional invoice data; dispatch, posting, receipts and customer allocations remain in the customer OVA.",
      columns: [column("invoice", "Invoice", { emphasis: true }), column("customer", "Customer"), column("invoice_date", "Invoice date"), column("due_date", "Due date"), column("total", "Total", { align: "right", sensitive: true }), column("paid", "Paid", { align: "right", sensitive: true }), column("balance", "Balance", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { invoice: "INV-2026-402", customer: "Kumul Retail", invoice_date: "2026-12-09", due_date: "2027-01-08", total: "3,900.00", paid: "1,000.00", balance: "2,900.00", status: "Posted" },
        { invoice: "INV-2026-397", customer: "Highlands Projects", invoice_date: "2026-12-06", due_date: "2026-12-21", total: "1,260.00", paid: "1,260.00", balance: "0.00", status: "Paid" },
      ],
    }],
  },
  "finance.journals": {
    title: "General ledger journals",
    description: "Read-only journal register and balanced debit/credit examples from the OVA finance workspace.",
    stats: [
      { label: "Journal entries", value: "38", hint: "Synthetic accounting records" },
      { label: "Awaiting approval", value: "2", hint: "Maker/checker queue" },
      { label: "Out of balance", value: "0", hint: "Sample control result" },
    ],
    tables: [{
      title: "General ledger journal register",
      description: "Amounts are synthetic PGK examples. This preview cannot create, approve or post a journal.",
      columns: [column("journal", "Journal", { emphasis: true }), column("date", "Journal date"), column("source", "Source"), column("description", "Description"), column("debit", "Debit", { align: "right", sensitive: true }), column("credit", "Credit", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { journal: "JRN-2026-188", date: "2026-12-10", source: "Supplier payment", description: "Settlement of supplier invoice", debit: "4,250.00", credit: "4,250.00", status: "Posted" },
        { journal: "JRN-2026-187", date: "2026-12-10", source: "Sales invoice", description: "Daily sales invoice posting", debit: "6,820.00", credit: "6,820.00", status: "Posted" },
        { journal: "JRN-2026-186", date: "2026-12-09", source: "Manual", description: "Month-end accrual", debit: "1,500.00", credit: "1,500.00", status: "Pending" },
      ],
    }],
  },
  "finance.payments": {
    title: "Supplier payments",
    description: "Read-only payment register showing supplier settlement references, payment method, allocation and approval state.",
    stats: [
      { label: "Payments", value: "14", hint: "Synthetic settlement records" },
      { label: "Awaiting approval", value: "1", hint: "Independent finance approval" },
      { label: "Reconciled", value: "12", hint: "Sample bank matching" },
    ],
    tables: [{
      title: "Supplier payment register",
      description: "No bank transfer or GL posting is initiated from this view.",
      columns: [column("reference", "Payment", { emphasis: true }), column("supplier", "Supplier"), column("date", "Payment date"), column("method", "Method"), column("amount", "Amount", { align: "right", sensitive: true }), column("allocation", "Bill allocation"), column("status", "Status")],
      rows: [
        { reference: "PAY-2026-048", supplier: "Highlands Industrial", date: "2026-12-10", method: "Bank transfer", amount: "4,250.00", allocation: "BILL-2026-109", status: "Reconciled" },
        { reference: "PAY-2026-047", supplier: "Coastal Supplies", date: "2026-12-09", method: "Bank transfer", amount: "2,180.00", allocation: "BILL-2026-106", status: "Awaiting approval" },
      ],
    }],
  },
  "finance.receipts": {
    title: "Customer receipts",
    description: "Read-only customer receipt allocation and settlement examples. Actual cash/bank receipts remain local to the OVA.",
    stats: [
      { label: "Receipts", value: "22", hint: "Synthetic customer settlements" },
      { label: "Unallocated", value: "2", hint: "Allocation review" },
      { label: "Reconciled", value: "19", hint: "Sample receipt status" },
    ],
    tables: [{
      title: "Customer receipt register",
      description: "No money is collected, allocated or reconciled by the demo.",
      columns: [column("reference", "Receipt", { emphasis: true }), column("customer", "Customer"), column("date", "Received"), column("method", "Method"), column("amount", "Amount", { align: "right", sensitive: true }), column("allocation", "Invoice allocation"), column("status", "Status")],
      rows: [
        { reference: "RCT-2026-063", customer: "Kumul Retail", date: "2026-12-10", method: "Bank deposit", amount: "3,900.00", allocation: "INV-2026-402", status: "Allocated" },
        { reference: "RCT-2026-062", customer: "Highlands Projects", date: "2026-12-09", method: "EFTPOS", amount: "1,260.00", allocation: "Unallocated", status: "Review" },
      ],
    }],
  },
  "finance.statements": {
    title: "Customer statements & reminders",
    description: "Read-only customer statement and overdue-reminder workflow, including ageing and delivery status.",
    stats: [
      { label: "Statements", value: "11", hint: "Synthetic statement runs" },
      { label: "Overdue reminders", value: "4", hint: "Sample collection workflow" },
      { label: "Delivery", value: "Queued", hint: "No email/SMS is sent" },
    ],
    tables: [{
      title: "Customer statement activity",
      description: "Sample statement references; recipient details and actual notifications are not exposed.",
      columns: [column("statement", "Statement", { emphasis: true }), column("customer", "Customer"), column("period", "Period"), column("overdue", "Overdue invoices", { align: "right" }), column("balance", "Balance", { align: "right", sensitive: true }), column("reminder", "Reminder stage"), column("status", "Status")],
      rows: [
        { statement: "ST-2026-011", customer: "Kumul Retail", period: "Nov 2026", overdue: 2, balance: "3,450.00", reminder: "First reminder", status: "Prepared" },
        { statement: "ST-2026-010", customer: "Highlands Projects", period: "Nov 2026", overdue: 1, balance: "1,210.00", reminder: "Final reminder", status: "Not sent" },
      ],
    }],
  },
  "finance.credit-notes": {
    title: "Credit, debit notes & refunds",
    description: "Read-only customer adjustment register showing source invoices, adjustment reasons and refund status.",
    stats: [
      { label: "Credit/debit notes", value: "7", hint: "Synthetic adjustment records" },
      { label: "Refund reviews", value: "1", hint: "Finance approval" },
      { label: "Posted adjustments", value: "5", hint: "Sample accounting status" },
    ],
    tables: [{
      title: "Customer adjustment register",
      description: "No credit note, debit note or refund can be created or posted from this preview.",
      columns: [column("reference", "Adjustment", { emphasis: true }), column("type", "Type"), column("source_invoice", "Source invoice"), column("date", "Date"), column("reason", "Reason"), column("amount", "Amount", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { reference: "CN-2026-017", type: "Credit note", source_invoice: "INV-2026-397", date: "2026-12-09", reason: "Returned stock", amount: "480.00", status: "Posted" },
        { reference: "DN-2026-006", type: "Debit note", source_invoice: "INV-2026-391", date: "2026-12-08", reason: "Additional freight", amount: "125.00", status: "Approved" },
        { reference: "RF-2026-004", type: "Refund", source_invoice: "INV-2026-388", date: "2026-12-07", reason: "Customer overpayment", amount: "90.00", status: "Pending" },
      ],
    }],
  },
  "finance.supplier-credit-notes": {
    title: "Supplier credit notes",
    description: "Read-only supplier credit adjustment register and bill matching status.",
    stats: [
      { label: "Supplier credits", value: "6", hint: "Synthetic credit notes" },
      { label: "Awaiting matching", value: "1", hint: "Bill allocation review" },
      { label: "Posted", value: "4", hint: "Sample accounting status" },
    ],
    tables: [{
      title: "Supplier credit-note register",
      description: "No payable or supplier balance is altered from this view.",
      columns: [column("reference", "Credit note", { emphasis: true }), column("supplier", "Supplier"), column("source_bill", "Source bill"), column("date", "Date"), column("reason", "Reason"), column("amount", "Credit", { align: "right", sensitive: true }), column("status", "Status")],
      rows: [
        { reference: "SCN-2026-014", supplier: "Highlands Industrial", source_bill: "BILL-2026-099", date: "2026-12-10", reason: "Supplier return", amount: "360.00", status: "Posted" },
        { reference: "SCN-2026-013", supplier: "Coastal Supplies", source_bill: "BILL-2026-096", date: "2026-12-08", reason: "Price correction", amount: "125.00", status: "Awaiting match" },
      ],
    }],
  },
  "finance.banking": {
    title: "Banking & reconciliation",
    description: "Read-only bank account and reconciliation examples, including statement matching and unresolved variances.",
    stats: [
      { label: "Bank accounts", value: "3", hint: "Synthetic company accounts" },
      { label: "Unmatched lines", value: "2", hint: "Reconciliation review" },
      { label: "Last reconciliation", value: "10 Dec 2026", hint: "Sample period close" },
    ],
    tables: [{
      title: "Bank reconciliation register",
      description: "Account references are fictional; no bank connection or payment is made.",
      columns: [column("account", "Account", { emphasis: true }), column("bank", "Bank"), column("currency", "Currency"), column("statement_date", "Statement date"), column("statement_lines", "Lines", { align: "right" }), column("matched", "Matched", { align: "right" }), column("unmatched", "Unmatched", { align: "right" }), column("status", "Status")],
      rows: [
        { account: "BA-001", bank: "Demo PNG Bank", currency: "PGK", statement_date: "2026-12-10", statement_lines: 38, matched: 36, unmatched: 2, status: "Review" },
        { account: "BA-002", bank: "Demo Foreign Currency", currency: "USD", statement_date: "2026-12-09", statement_lines: 14, matched: 14, unmatched: 0, status: "Reconciled" },
      ],
    }],
  },
  "finance.fx": {
    title: "Foreign exchange rates",
    description: "Read-only FX rate register, approval state and effective-dated currency snapshots.",
    stats: [
      { label: "Currency pairs", value: "4", hint: "Synthetic rate records" },
      { label: "Pending approval", value: "1", hint: "Maker/checker control" },
      { label: "Revaluation", value: "Manual review", hint: "No journal is generated" },
    ],
    tables: [{
      title: "Approved FX rates",
      description: "Illustrative rates only; not a live market feed or advice for a real transaction.",
      columns: [column("pair", "Currency pair", { emphasis: true }), column("rate", "Rate"), column("effective", "Effective date"), column("source", "Source"), column("approved_by", "Approved by"), column("status", "Status")],
      rows: [
        { pair: "USD/PGK", rate: "3.9200", effective: "2026-12-10", source: "Demo treasury input", approved_by: "Finance HOD", status: "Approved" },
        { pair: "AUD/PGK", rate: "2.6100", effective: "2026-12-10", source: "Demo treasury input", approved_by: "Finance HOD", status: "Approved" },
        { pair: "NZD/PGK", rate: "2.2900", effective: "2026-12-11", source: "Pending review", approved_by: "—", status: "Pending" },
      ],
    }],
  },
  "finance.gst-summary": {
    title: "GST summary",
    description: "Read-only tax-control summary by return period and treatment. It is a display fixture, not tax advice or an IRC filing.",
    stats: [
      { label: "GST period", value: "Nov 2026", hint: "Synthetic monthly example" },
      { label: "Output GST", value: "PGK 0.00", hint: "Fictional demonstration data", sensitive: true },
      { label: "Input GST", value: "PGK 0.00", hint: "Fictional demonstration data", sensitive: true },
    ],
    tables: [{
      title: "GST treatment summary",
      description: "Actual GST calculations and filing status must be taken from the customer OVA and independently verified.",
      columns: [column("treatment", "Treatment", { emphasis: true }), column("documents", "Documents", { align: "right" }), column("taxable_sales", "Taxable sales", { align: "right", sensitive: true }), column("gst", "GST", { align: "right", sensitive: true }), column("control", "Control account")],
      rows: [
        { treatment: "Standard rated", documents: 18, taxable_sales: "0.00", gst: "0.00", control: "Output GST" },
        { treatment: "Zero rated", documents: 3, taxable_sales: "0.00", gst: "0.00", control: "Zero-rated sales" },
        { treatment: "Exempt", documents: 2, taxable_sales: "0.00", gst: "0.00", control: "Exempt sales" },
      ],
    }],
  },
  "finance.gst-returns": {
    title: "GST returns",
    description: "Read-only G1 return status and supporting-schedule coverage. No IRC or ITAS submission is performed by the website.",
    stats: [
      { label: "Return periods", value: "3", hint: "Synthetic G1 examples" },
      { label: "Awaiting approval", value: "1", hint: "Internal maker/checker" },
      { label: "External filing", value: "Not connected", hint: "IRC acceptance is not asserted" },
    ],
    tables: [{
      title: "GST return register",
      description: "The OVA filing reference is not proof of external IRC acceptance.",
      columns: [column("reference", "Return", { emphasis: true }), column("period", "Tax period"), column("prepared", "Prepared"), column("approved", "Approved by"), column("filing_reference", "External reference"), column("status", "Internal status")],
      rows: [
        { reference: "G1-2026-11", period: "Nov 2026", prepared: "Finance Manager", approved: "Finance HOD", filing_reference: "Not verified", status: "Approved" },
        { reference: "G1-2026-10", period: "Oct 2026", prepared: "Accountant", approved: "Finance HOD", filing_reference: "Manual record only", status: "Filed internally" },
      ],
    }],
  },
  "finance.gst-withholding": {
    title: "GST withholding certificates",
    description: "Read-only supplier/customer certificate evidence register. Actual supplier certificates and eligibility are not available in the central demo.",
    stats: [
      { label: "Certificate records", value: "5", hint: "Synthetic certificate references" },
      { label: "Awaiting verification", value: "1", hint: "Evidence review" },
      { label: "External evidence", value: "Not connected", hint: "No IRC verification" },
    ],
    tables: [{
      title: "Withholding certificate register",
      description: "No supplier payment or GST credit is created by this preview.",
      columns: [column("certificate", "Certificate", { emphasis: true }), column("supplier", "Supplier"), column("date", "Date"), column("amount", "Withheld amount", { align: "right", sensitive: true }), column("evidence", "Evidence reference"), column("status", "Status")],
      rows: [
        { certificate: "GWC-2026-005", supplier: "Highlands Industrial", date: "2026-12-08", amount: "180.00", evidence: "SYNTH-GW-005", status: "Verified (sample)" },
        { certificate: "GWC-2026-004", supplier: "Coastal Supplies", date: "2026-12-06", amount: "95.00", evidence: "Pending", status: "Awaiting verification" },
      ],
    }],
  },
  "finance.section-65a": {
    title: "Section 65A withholding",
    description: "Read-only withholding-agent notice, calculation, remittance and supplier-advice examples. Not an official notice, IRC return or remittance.",
    stats: [
      { label: "Notices", value: "2", hint: "Synthetic company/supplier scope" },
      { label: "Remittance batches", value: "3", hint: "Sample calculations" },
      { label: "IRC acceptance", value: "Not verified", hint: "No live filing connection" },
    ],
    tables: [{
      title: "Section 65A workflow register",
      description: "The live OVA applies the effective notice to supplier settlement and records remittance and advice evidence.",
      columns: [column("reference", "Reference", { emphasis: true }), column("scope", "Notice scope"), column("effective", "Effective from"), column("supplier", "Supplier scope"), column("form", "Remittance form"), column("batch", "Batch"), column("status", "Status")],
      rows: [
        { reference: "65A-NOT-002", scope: "Named suppliers", effective: "2026-10-01", supplier: "2 suppliers", form: "G2 (sample)", batch: "65A-RMT-003", status: "Prepared" },
        { reference: "65A-NOT-001", scope: "Company notice", effective: "2026-07-01", supplier: "All suppliers in sample scope", form: "Confirm with IRC", batch: "65A-RMT-002", status: "Reference only" },
      ],
    }],
  },,
  "merchandising.campaigns": {
    title: "Merchandising campaigns & assortment",
    description: "Synthetic promotion planning, product assortment, store placement and approval examples for Kumul Trade & Logistics. This preview does not change live product prices, stock or customer orders.",
    stats: [
      { label: "Campaigns", value: "4", hint: "Synthetic campaign register" },
      { label: "Awaiting approval", value: "1", hint: "Merchandising HOD queue" },
      { label: "Planned products", value: "18", hint: "Across sample campaigns" },
      { label: "Active promotions", value: "2", hint: "Evaluation-only examples" },
    ],
    tables: [{
      title: "Campaign register",
      description: "Sample promotional campaigns, date windows, PGK budgets and workflow states.",
      columns: [column("reference", "Campaign", { emphasis: true }), column("campaign_type", "Type"), column("period", "Campaign period"), column("products", "Products", { align: "right" }), column("budget", "Budget (PGK)", { align: "right" }), column("discount", "Discount", { align: "right" }), column("status", "Status"), column("approval", "Approval")],
      rows: [
        { reference: "MCH-2026-014", campaign_type: "Seasonal", period: "2026-12-01 – 2026-12-31", products: 8, budget: 12000, discount: "10%", status: "Active", approval: "Approved · Merchandising HOD" },
        { reference: "MCH-2026-013", campaign_type: "Promotion", period: "2026-12-10 – 2026-12-24", products: 5, budget: 4500, discount: "15%", status: "Pending", approval: "Awaiting Merchandising HOD" },
        { reference: "MCH-2026-012", campaign_type: "Clearance", period: "2026-11-15 – 2026-12-15", products: 3, budget: 1800, discount: "20%", status: "Active", approval: "Approved · Merchandising HOD" },
        { reference: "MCH-2026-011", campaign_type: "Product launch", period: "2027-01-05 – 2027-01-31", products: 2, budget: 7000, discount: "5%", status: "Draft", approval: "Not submitted" },
      ],
    }],
  },
};
