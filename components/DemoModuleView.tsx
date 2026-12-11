"use client";

import { useMemo, useState } from "react";
import { Download, Filter, LockKeyhole, Search, ShieldCheck, X } from "lucide-react";
import type { DemoModuleData, DemoModuleTable } from "@/lib/dashboard-data";
import { formatDemoCell } from "@/lib/format";
import { DemoActionPanel } from "@/components/DemoActionPanel";
import { getDemoAllowedActions } from "@/lib/access-control";

function StatusPill({ value }: { value: string }) {
  const normalized = value.toLowerCase();
  const style = normalized.includes("paid") || normalized.includes("active") || normalized.includes("delivered") || normalized.includes("approved")
    ? "bg-emerald-50 text-emerald-700"
    : normalized.includes("overdue") || normalized.includes("low") || normalized.includes("draft") || normalized.includes("pending")
      ? "bg-amber-50 text-amber-700"
      : "bg-slate-100 text-slate-600";
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold capitalize ${style}`}>{value}</span>;
}

const DATE_KEY = /(date|created|updated|due|at)$/i;
const STATUS_KEY = /(status|state|stage)$/i;
const DATE_FIELDS = (table: DemoModuleTable) => table.columns.filter((column) => DATE_KEY.test(column.key));
const STATUS_FIELDS = (table: DemoModuleTable) => table.columns.filter((column) => STATUS_KEY.test(column.key));
type QueryRule = { id: number; field: string; operator: "contains" | "equals" | "not_equals" | "starts_with" | "greater_than" | "less_than"; value: string };

const CATEGORY_FIELDS = (table: DemoModuleTable) => table.columns.filter((column) => {
  if (DATE_KEY.test(column.key) || STATUS_KEY.test(column.key)) return false;
  const values = new Set(table.rows.map((row) => String(row[column.key] ?? "")).filter(Boolean));
  return values.size > 1 && values.size <= 12 && table.rows.some((row) => typeof row[column.key] === "string");
});

function DataTable({ table }: { table: DemoModuleTable }) {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [queryRules, setQueryRules] = useState<QueryRule[]>([]);
  const [nextRuleId, setNextRuleId] = useState(1);
  const [sortKey, setSortKey] = useState(table.columns[0]?.key ?? "");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return table.rows.filter((row) => {
      if (term && !table.columns.some((column) => String(row[column.key] ?? "").toLocaleLowerCase().includes(term))) return false;
      if (Object.entries(filters).some(([key, value]) => value && String(row[key] ?? "") !== value)) return false;
      if (queryRules.some((rule) => {
        const actual = String(row[rule.field] ?? "").toLocaleLowerCase();
        const expected = rule.value.trim().toLocaleLowerCase();
        if (!expected) return false;
        if (rule.operator === "contains") return !actual.includes(expected);
        if (rule.operator === "equals") return actual !== expected;
        if (rule.operator === "not_equals") return actual === expected;
        if (rule.operator === "starts_with") return !actual.startsWith(expected);
        const left = Number(actual); const right = Number(expected);
        if (!Number.isFinite(left) || !Number.isFinite(right)) return true;
        return rule.operator === "greater_than" ? left <= right : left >= right;
      })) return false;
      const dateColumn = DATE_FIELDS(table).find((column) => row[column.key] != null);
      if (dateColumn && (fromDate || toDate)) {
        const date = String(row[dateColumn.key] ?? "").slice(0, 10);
        if (fromDate && date < fromDate) return false;
        if (toDate && date > toDate) return false;
      }
      return true;
    }).sort((a, b) => {
      const left = a[sortKey] ?? "";
      const right = b[sortKey] ?? "";
      const leftNumber = Number(left);
      const rightNumber = Number(right);
      const comparison = left !== "" && right !== "" && Number.isFinite(leftNumber) && Number.isFinite(rightNumber)
        ? leftNumber - rightNumber
        : String(left).localeCompare(String(right), undefined, { numeric: true, sensitivity: "base" });
      return sortDirection === "asc" ? comparison : -comparison;
    });
  }, [table, search, filters, fromDate, toDate, queryRules, sortKey, sortDirection]);

  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);
  const hasActiveFilters = Boolean(search || fromDate || toDate || Object.values(filters).some(Boolean) || queryRules.some((rule) => rule.value.trim()));

  function clearFilters() {
    setSearch(""); setFilters({}); setFromDate(""); setToDate(""); setQueryRules([]); setPage(1);
  }

  function exportCsv() {
    const headers = table.columns.map((column) => column.label);
    const rows = filteredRows.map((row) => table.columns.map((column) => String(row[column.key] ?? "")));
    const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = `${table.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`;
    anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="border-b border-slate-100 px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-sm font-semibold text-slate-900">{table.title}</h2><p className="mt-1 text-[11px] text-slate-500">{table.description}</p></div>
          <button type="button" onClick={exportCsv} disabled={filteredRows.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"><Download className="h-3.5 w-3.5" /> Export CSV</button>
        </div>
        {table.rows.length > 0 && <div className="mt-4 space-y-3">
          <div className="flex flex-col gap-2 lg:flex-row">
            <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={`Search ${table.title.toLowerCase()}...`} className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-50" /></label>
            <div className="flex flex-wrap gap-2">
              {[...STATUS_FIELDS(table), ...CATEGORY_FIELDS(table)].map((column) => {
                const values = [...new Set(table.rows.map((row) => String(row[column.key] ?? "")).filter(Boolean))].sort();
                return <select key={column.key} aria-label={`Filter by ${column.label}`} value={filters[column.key] ?? ""} onChange={(event) => { setFilters((old) => ({ ...old, [column.key]: event.target.value })); setPage(1); }} className="h-10 min-w-[130px] rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-blue-300"><option value="">All {column.label}</option>{values.map((value) => <option key={value} value={value}>{value}</option>)}</select>;
              })}
              <label className="flex h-10 items-center gap-2 rounded-lg border border-slate-200 px-3 text-[11px] text-slate-500"><Filter className="h-3.5 w-3.5" /><span>Sort</span><select aria-label="Sort records" value={sortKey} onChange={(event) => { setSortKey(event.target.value); setPage(1); }} className="max-w-[130px] bg-transparent text-xs text-slate-700 outline-none">{table.columns.map((column) => <option key={column.key} value={column.key}>{column.label}</option>)}</select><button type="button" aria-label={sortDirection === "asc" ? "Sort descending" : "Sort ascending"} onClick={() => setSortDirection((value) => value === "asc" ? "desc" : "asc")} className="rounded px-1 font-semibold text-blue-700 hover:bg-blue-50">{sortDirection === "asc" ? "↑" : "↓"}</button></label>
            </div>
          </div>
          <details className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-slate-700"><Filter className="h-3.5 w-3.5 text-blue-600" /> Advanced query <span className="font-normal text-slate-400">· combine conditions (AND)</span></summary>
            <div className="mt-3 space-y-2">
              {queryRules.map((rule) => <div key={rule.id} className="grid grid-cols-1 gap-2 sm:grid-cols-[1.2fr_1fr_1.2fr_auto]">
                <select aria-label="Query field" value={rule.field} onChange={(event) => setQueryRules((items) => items.map((item) => item.id === rule.id ? { ...item, field: event.target.value } : item))} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs">{table.columns.map((column) => <option key={column.key} value={column.key}>{column.label}</option>)}</select>
                <select aria-label="Query operator" value={rule.operator} onChange={(event) => setQueryRules((items) => items.map((item) => item.id === rule.id ? { ...item, operator: event.target.value as QueryRule["operator"] } : item))} className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="contains">Contains</option><option value="equals">Equals</option><option value="not_equals">Does not equal</option><option value="starts_with">Starts with</option><option value="greater_than">Greater than (numeric)</option><option value="less_than">Less than (numeric)</option></select>
                <input aria-label="Query value" value={rule.value} onChange={(event) => { setQueryRules((items) => items.map((item) => item.id === rule.id ? { ...item, value: event.target.value } : item)); setPage(1); }} placeholder="Enter value" className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs outline-none focus:border-blue-300" />
                <button type="button" aria-label="Remove query condition" onClick={() => setQueryRules((items) => items.filter((item) => item.id !== rule.id))} className="h-9 rounded-lg px-3 text-xs font-medium text-slate-500 hover:bg-white hover:text-rose-600">Remove</button>
              </div>)}
              <button type="button" onClick={() => { setQueryRules((items) => [...items, { id: nextRuleId, field: table.columns[0]?.key ?? "", operator: "contains", value: "" }]); setNextRuleId((id) => id + 1); }} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-blue-700 hover:bg-blue-50">+ Add condition</button>
            </div>
          </details>
          {DATE_FIELDS(table).length > 0 && <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-medium text-slate-500">Date range</span><input aria-label="From date" type="date" value={fromDate} onChange={(event) => { setFromDate(event.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 px-2 text-xs text-slate-600 outline-none focus:border-blue-300" /><span className="text-xs text-slate-400">to</span><input aria-label="To date" type="date" value={toDate} onChange={(event) => { setToDate(event.target.value); setPage(1); }} className="h-9 rounded-lg border border-slate-200 px-2 text-xs text-slate-600 outline-none focus:border-blue-300" />{hasActiveFilters && <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900"><X className="h-3 w-3" /> Clear filters</button>}</div>}
          {DATE_FIELDS(table).length === 0 && hasActiveFilters && <div><button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900"><X className="h-3 w-3" /> Clear filters</button></div>}
        </div>}
      </div>
      {table.rows.length === 0 ? <div className="px-5 py-10 text-center text-sm text-slate-400">No synthetic records are available in this section yet.</div> : <>
        <div className="soft-scrollbar overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="bg-slate-50/80 text-[10px] uppercase tracking-[.12em] text-slate-400"><tr>{table.columns.map((column) => <th key={column.key} aria-sort={sortKey === column.key ? (sortDirection === "asc" ? "ascending" : "descending") : "none"} className={`whitespace-nowrap px-5 py-3 font-semibold ${column.align === "right" ? "text-right" : ""}`}><button type="button" onClick={() => { if (sortKey === column.key) setSortDirection((value) => value === "asc" ? "desc" : "asc"); else { setSortKey(column.key); setSortDirection("asc"); } }} className="inline-flex items-center gap-1 hover:text-blue-700">{column.label}{sortKey === column.key && <span>{sortDirection === "asc" ? "↑" : "↓"}</span>}</button></th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {pageRows.map((row, index) => <tr key={String(row.id ?? row.ref ?? (safePage - 1) * pageSize + index)} className="transition hover:bg-slate-50/70">{table.columns.map((column) => {
                const value = formatDemoCell(column.key, row[column.key]);
                const isStatus = STATUS_KEY.test(column.key);
                return <td key={column.key} className={`whitespace-nowrap px-5 py-3.5 ${column.align === "right" ? "text-right" : ""} ${column.emphasis ? "font-semibold text-slate-900" : "text-slate-600"}`}>{isStatus ? <StatusPill value={value} /> : value}</td>;
              })}</tr>)}
              {pageRows.length === 0 && <tr><td colSpan={table.columns.length} className="px-5 py-10 text-center text-xs text-slate-400">No records match these search and filter conditions.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
          <span className="text-[10px] text-slate-400">Showing {filteredRows.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, filteredRows.length)} of {filteredRows.length} matching · {table.rows.length} total records</span>
          <div className="flex items-center gap-2"><label className="text-[10px] text-slate-500">Rows <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="ml-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"><option>10</option><option>25</option><option>50</option></select></label><button type="button" disabled={safePage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Previous</button><span className="text-[10px] text-slate-500">{safePage} / {pageCount}</span><button type="button" disabled={safePage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40">Next</button></div>
        </div>
      </>}
    </section>
  );
}

const TABLES_BY_OVA_SUBMODULE: Record<string, string[]> = {
  "inventory/products": ["Stock by product and location"],
  "inventory/movements": ["Recent stock movements"],
  "procurement/orders": ["Purchase orders"],
  "sales/orders": ["Sales orders"],
  "hr/people": ["Employee directory"],
  "payroll/runs": ["Payroll run register"],
};

export function DemoModuleView({ data, roleCode, submodulePath, sensitiveFieldsVisible, moduleKey, submoduleKey, readOnly }: { data: DemoModuleData; roleCode: string; submodulePath?: string; sensitiveFieldsVisible: boolean; moduleKey: string; submoduleKey: string; readOnly: boolean }) {
  const focusTitles = submodulePath ? TABLES_BY_OVA_SUBMODULE[submodulePath] : undefined;
  const visibleTables = focusTitles ? data.tables.filter((table) => focusTitles.includes(table.title)) : data.tables;
  return (
    <div className="animate-float-in">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><div className="text-xs font-medium text-slate-400">Company workspace / {data.title}</div><h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">{data.title}</h1><p className="mt-1 max-w-2xl text-sm text-slate-500">{data.description}</p></div><span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-2 text-[10px] font-semibold text-blue-700"><LockKeyhole className="h-3.5 w-3.5" /> {readOnly ? "Read-only administrator" : "Role-based evaluation"}</span></div>
      <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/70 px-4 py-3 text-xs text-blue-900"><ShieldCheck className="h-4 w-4 shrink-0 text-blue-600" /><span className="font-semibold">Synthetic test records</span><span className="text-blue-700">· {readOnly ? "This administrator account can review the test company but cannot change evaluation records." : "Available workflow actions depend on the permissions assigned to this staff role."}</span>{!sensitiveFieldsVisible && <span className="font-semibold text-blue-800">Sensitive fields are hidden for this role.</span>}</div>
      <section className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{data.stats.map((stat) => <div key={stat.label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="text-xs font-medium text-slate-500">{stat.label}</div><div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">{stat.value}</div>{stat.hint && <div className="mt-2 text-[10px] text-slate-400">{stat.hint}</div>}</div>)}</section>
      <div className="space-y-5">{visibleTables.map((table) => <DataTable key={table.title} table={table} />)}</div>
      <DemoActionPanel moduleKey={moduleKey} submoduleKey={submoduleKey} allowedActions={getDemoAllowedActions(roleCode, moduleKey, submoduleKey)} readOnly={readOnly} />
      <div className="mt-6 text-[10px] text-slate-400">Demo workspace data and evaluation workflow actions are stored separately from the ANERP production ERP database.</div>
    </div>
  );
}
