"use client";

import { useMemo, useState } from "react";
import { Activity, Download, FileText, Search } from "lucide-react";

type Invoice = { number: string; date: string; dueDate: string; customer: string; balance?: number };
type ActivityItem = { id: string; eventType: string; title: string; detail: string | null; occurredAt: string; branchName: string | null };

function csvDownload(name: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = name; anchor.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function DashboardRecentData({ invoices, activity, canViewSensitive }: {
  invoices: Invoice[];
  activity: ActivityItem[];
  canViewSensitive: boolean;
}) {
  const [tab, setTab] = useState<"invoices" | "activity">("invoices");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const invoiceRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return invoices.filter((row) => {
      if (term && ![row.number, row.customer, row.date, row.dueDate].some((value) => String(value ?? "").toLocaleLowerCase().includes(term))) return false;
      if (from && row.date < from) return false;
      if (to && row.date > to) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [invoices, search, from, to]);

  const activityRows = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return activity.filter((row) => {
      if (term && ![row.title, row.detail, row.eventType, row.branchName].some((value) => String(value ?? "").toLocaleLowerCase().includes(term))) return false;
      const date = row.occurredAt.slice(0, 10);
      if (from && date < from) return false;
      if (to && date > to) return false;
      return true;
    }).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  }, [activity, search, from, to]);

  const rows = tab === "invoices" ? invoiceRows : activityRows;
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const pageRows = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

  function changeTab(next: "invoices" | "activity") {
    setTab(next); setSearch(""); setFrom(""); setTo(""); setPage(1);
  }
  function exportRows() {
    if (tab === "invoices") {
      const headers = canViewSensitive ? ["Invoice", "Customer", "Invoice date", "Due date", "Balance"] : ["Invoice", "Customer", "Invoice date", "Due date"];
      const values = invoiceRows.map((row) => canViewSensitive
        ? [row.number, row.customer, row.date, row.dueDate, String(row.balance ?? 0)]
        : [row.number, row.customer, row.date, row.dueDate]);
      csvDownload("ANERP-invoices.csv", [headers, ...values]);
    } else {
      csvDownload("ANERP-activity.csv", [["Date", "Event", "Details", "Branch"], ...activityRows.map((row) => [row.occurredAt, row.title, row.detail ?? "", row.branchName ?? ""])]);
    }
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div><h2 className="text-sm font-semibold text-slate-900">Recent records</h2><p className="mt-1 text-[11px] text-slate-500">Search, filter by date and export the visible role-scoped dataset.</p></div>
        <button type="button" onClick={exportRows} disabled={rows.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40"><Download className="h-3.5 w-3.5" /> Export CSV</button>
      </div>
      <div className="flex gap-1 border-b border-slate-100 px-5 pt-3">
        <button type="button" onClick={() => changeTab("invoices")} className={`inline-flex items-center gap-2 rounded-t-lg px-3 py-2 text-xs font-semibold ${tab === "invoices" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-800"}`}><FileText className="h-3.5 w-3.5" /> Invoices ({invoices.length})</button>
        <button type="button" onClick={() => changeTab("activity")} className={`inline-flex items-center gap-2 rounded-t-lg px-3 py-2 text-xs font-semibold ${tab === "activity" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500 hover:text-slate-800"}`}><Activity className="h-3.5 w-3.5" /> Activity ({activity.length})</button>
      </div>
      <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row">
        <label className="relative min-w-0 flex-1"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder={tab === "invoices" ? "Search invoice or customer..." : "Search activity, details or branch..."} className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-300" /></label>
        <input type="date" aria-label="From date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-slate-200 px-3 text-xs text-slate-600" />
        <input type="date" aria-label="To date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} className="h-10 rounded-lg border border-slate-200 px-3 text-xs text-slate-600" />
      </div>
      <div className="overflow-x-auto">
        {tab === "invoices" ? <table className="w-full min-w-[520px] text-left text-xs">
          <thead className="bg-slate-50/70 text-[10px] uppercase tracking-[.12em] text-slate-400"><tr><th className="px-5 py-3">Invoice</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Date</th><th className="px-4 py-3">Due</th>{canViewSensitive && <th className="px-4 py-3 text-right">Balance</th>}</tr></thead>
          <tbody className="divide-y divide-slate-100">{(pageRows as Invoice[]).map((row) => <tr key={row.number} className="hover:bg-slate-50/60"><td className="px-5 py-3.5 font-semibold text-blue-700">{row.number}</td><td className="px-4 py-3.5 text-slate-600">{row.customer}</td><td className="px-4 py-3.5 text-slate-500">{row.date}</td><td className="px-4 py-3.5 text-slate-500">{row.dueDate}</td>{canViewSensitive && <td className="px-4 py-3.5 text-right font-semibold text-slate-800">{new Intl.NumberFormat("en-PG",{style:"currency",currency:"PGK"}).format(row.balance ?? 0)}</td>}</tr>)}</tbody>
        </table> : <table className="w-full min-w-[520px] text-left text-xs">
          <thead className="bg-slate-50/70 text-[10px] uppercase tracking-[.12em] text-slate-400"><tr><th className="px-5 py-3">Event</th><th className="px-4 py-3">Details</th><th className="px-4 py-3">Branch</th><th className="px-4 py-3">Occurred</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{(pageRows as ActivityItem[]).map((row) => <tr key={row.id} className="hover:bg-slate-50/60"><td className="px-5 py-3.5 font-semibold text-slate-800">{row.title}<div className="mt-1 text-[10px] font-normal text-slate-400">{row.eventType}</div></td><td className="px-4 py-3.5 text-slate-600">{row.detail || "Company activity"}</td><td className="px-4 py-3.5 text-slate-500">{row.branchName || "—"}</td><td className="px-4 py-3.5 text-slate-500">{new Intl.DateTimeFormat("en-PG",{dateStyle:"medium",timeStyle:"short"}).format(new Date(row.occurredAt))}</td></tr>)}</tbody>
        </table>}
        {pageRows.length === 0 && <div className="px-5 py-10 text-center text-xs text-slate-400">No records match the current search and date filters.</div>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3"><span className="text-[10px] text-slate-400">Showing {rows.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, rows.length)} of {rows.length} matching records</span><div className="flex items-center gap-2"><button type="button" disabled={safePage <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 disabled:opacity-40">Previous</button><span className="text-[10px] text-slate-500">{safePage} / {pageCount}</span><button type="button" disabled={safePage >= pageCount} onClick={() => setPage((value) => value + 1)} className="rounded-md border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 disabled:opacity-40">Next</button></div></div>
    </section>
  );
}
