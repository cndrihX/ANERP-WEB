"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, CircleAlert, FilePlus2, LoaderCircle, Send, X } from "lucide-react";

type ActionRecord = {
  id: string;
  reference: string;
  title: string;
  status: "draft" | "submitted" | "approved" | "posted" | "completed" | "rejected";
  module_key: string;
  submodule_key: string;
  created_by_name: string;
  is_creator: boolean;
  updated_at: string;
};

const ACTION_SUBMODULES: Record<string, string[]> = {
  finance: ["overview", "journals", "bills", "invoices", "payments", "receipts"],
  payroll: ["runs"],
  sales: ["orders", "pos"],
  procurement: ["orders", "matching"],
  hr: ["people", "leave"],
  inventory: ["products", "counts", "transfers", "movements"],
  merchandising: ["campaigns"],
};

const statusStyle: Record<ActionRecord["status"], string> = {
  draft: "bg-slate-100 text-slate-700",
  submitted: "bg-amber-50 text-amber-700",
  approved: "bg-blue-50 text-blue-700",
  posted: "bg-emerald-50 text-emerald-700",
  completed: "bg-slate-100 text-slate-700",
  rejected: "bg-rose-50 text-rose-700",
};

export function DemoActionPanel({ moduleKey, submoduleKey, allowedActions, readOnly }: {
  moduleKey: string;
  submoduleKey: string;
  allowedActions: string[];
  readOnly: boolean;
}) {
  const [records, setRecords] = useState<ActionRecord[]>([]);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const supportedScope = ACTION_SUBMODULES[moduleKey]?.includes(submoduleKey) ?? false;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ module: moduleKey, submodule: submoduleKey });
      const response = await fetch(`/api/demo/actions?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Evaluation workflow could not be loaded.");
      setRecords(data.records || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Evaluation workflow could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [moduleKey, submoduleKey]);

  useEffect(() => { if (supportedScope) void load(); }, [load, supportedScope]);

  async function perform(action: string, record?: ActionRecord, form?: { title: string; note: string }) {
    if (!supportedScope) return;
    const key = record ? `${record.id}:${action}` : action;
    setBusy(key);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/demo/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          module: moduleKey,
          submodule: record?.submodule_key || submoduleKey,
          action,
          recordId: record?.id,
          title: form?.title,
          note: form?.note,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Evaluation action failed.");
      setNotice(action === "create" ? (moduleKey === "merchandising" ? "Campaign draft created in the test-company workflow." : "Draft created in the test-company workflow.") : `${moduleKey === "merchandising" ? "Campaign" : "Record"} ${data.record.reference} moved to ${moduleKey === "merchandising" && data.record.status === "posted" ? "active" : data.record.status}.`);
      if (action === "create") {
        setTitle("");
        setNote("");
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Evaluation action failed.");
    } finally {
      setBusy("");
    }
  }

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!readOnly && allowedActions.includes("create")) void perform("create", undefined, { title, note });
  }

  if (!supportedScope) return null;

  const canCreate = !readOnly && allowedActions.includes("create");
  const canSubmit = !readOnly && allowedActions.includes("submit");
  const canApprove = !readOnly && (allowedActions.includes("approve") || allowedActions.includes("reject"));
  const canPost = !readOnly && allowedActions.includes("post");
  const canComplete = !readOnly && allowedActions.includes("complete");

  return (
    <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Evaluation workflow sandbox</h2>
          <p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">Test draft, submission, approval and posting steps using isolated synthetic records. These actions never post to the customer OVA or its operational books.</p>
        </div>
        <span className="rounded-full bg-blue-50 px-3 py-1.5 text-[10px] font-semibold text-blue-700">{readOnly ? "Read only" : allowedActions.length ? "Role-based actions" : "View only"}</span>
      </div>

      {canCreate && (
        <form onSubmit={create} className="grid gap-3 border-b border-slate-100 bg-slate-50/70 p-5">
          <div className="text-xs font-semibold text-slate-700">{moduleKey === "merchandising" ? "Create a campaign draft" : "Create a test record"}</div>
          <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={180} minLength={3} required
            placeholder={moduleKey === "merchandising" ? "Campaign title / description" : "Record title / description"}
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
          <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={1000} rows={2}
            placeholder="Optional evaluation note"
            className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs text-slate-800 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" />
          <div><button disabled={Boolean(busy)} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-60">
            {busy === "create" ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <FilePlus2 className="h-3.5 w-3.5" />} Create draft
          </button></div>
        </form>
      )}

      {(error || notice) && <div className={`mx-5 mt-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs ${error ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
        {error ? <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />}
        <span>{error || notice}</span>
      </div>}

      <div className="divide-y divide-slate-100">
        {loading ? <div className="px-5 py-8 text-center text-xs text-slate-400"><LoaderCircle className="mr-2 inline h-4 w-4 animate-spin" />Loading evaluation records…</div>
          : records.length === 0 ? <div className="px-5 py-8 text-center text-xs text-slate-400">No workflow records yet for this module. Create a draft when your role allows it.</div>
          : records.map((record) => (
            <article key={record.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-semibold text-blue-700">{record.reference}</span>
                  <span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold uppercase ${statusStyle[record.status]}`}>{moduleKey === "merchandising" && record.status === "posted" ? "active" : record.status}</span>
                </div>
                <div className="mt-1.5 truncate text-xs font-semibold text-slate-800">{record.title}</div>
                <div className="mt-1 text-[10px] text-slate-400">Created by {record.created_by_name} · {record.submodule_key.replaceAll("-", " ")}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {record.status === "draft" && canSubmit && <button onClick={() => void perform("submit", record)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 disabled:opacity-50"><Send className="h-3 w-3" /> Submit</button>}
                {record.status === "submitted" && canApprove && ((allowedActions.includes("approve") && !record.is_creator) || allowedActions.includes("reject")) && <>
                  {allowedActions.includes("approve") && !record.is_creator && <button onClick={() => void perform("approve", record)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50"><Check className="h-3 w-3" /> Approve</button>}
                  {allowedActions.includes("reject") && <button onClick={() => void perform("reject", record)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 px-3 py-2 text-[10px] font-semibold text-rose-700 disabled:opacity-50"><X className="h-3 w-3" /> Reject</button>}
                </>}
                {record.status === "approved" && canPost && !record.is_creator && <button onClick={() => void perform("post", record)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-2 text-[10px] font-semibold text-white disabled:opacity-50"><Check className="h-3 w-3" /> {moduleKey === "merchandising" ? "Activate campaign" : "Post to demo ledger"}</button>}
                {moduleKey === "merchandising" && record.status === "posted" && canComplete && <button onClick={() => void perform("complete", record)} disabled={Boolean(busy)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-700 disabled:opacity-50"><Check className="h-3 w-3" /> Complete campaign</button>}
                {busy.startsWith(`${record.id}:`) && <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />}
              </div>
            </article>
          ))}
      </div>
      <div className="border-t border-slate-100 px-5 py-3 text-[10px] text-slate-400">Company test tenant only · permission checked by server and database · all changes remain synthetic</div>
    </section>
  );
}
