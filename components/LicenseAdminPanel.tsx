"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Copy, FileKey, RefreshCw, ShieldCheck, CheckCircle2, XCircle, Undo2, CalendarClock, PencilLine } from "lucide-react";

type Company = { id: string; display_name: string };
type Plan = { code: string; name: string; duration_months: number };
type Location = { code: string; name: string; location: string | null };
type License = {
  id: string; status: string; issued_at: string; starts_at: string; expires_at: string;
  company_name: string; company_id: string; operating_locations: Location[];
  plan_name: string; plan_code: string; installation_id: string | null; last_validated_at: string | null;
  last_change_action: string | null; last_change_reason: string | null;
  previous_expires_at: string | null; last_change_expires_at: string | null; can_rollback: boolean;
};
type LicenseRequest = {
  id: string; company_id: string; company_name: string; legal_name: string; contact_name: string | null;
  contact_email: string; requester_name: string | null; requester_email: string | null; plan_code: string;
  plan_name: string; duration_months: number; operating_locations: Location[]; message: string | null;
  status: string; review_notes: string | null; created_at: string; reviewed_at: string | null;
};
type OperationKind = "renew" | "correct_term" | "rollback_change";
type LicenseChange = {
  id: number; action: string; reason: string; previous_plan_code: string; new_plan_code: string;
  previous_expires_at: string; new_expires_at: string; reverses_event_id: number | null; created_at: string;
};

function addMonthsClamped(dateValue: string, months: number) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.toLocaleDateString("en-PG", { timeZone: "Pacific/Port_Moresby", year: "numeric", month: "short", day: "numeric" });
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-PG", { timeZone: "Pacific/Port_Moresby", year: "numeric", month: "short", day: "numeric" });
}

export function LicenseAdminPanel() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [licenses, setLicenses] = useState<License[]>([]);
  const [requests, setRequests] = useState<LicenseRequest[]>([]);
  const [companyId, setCompanyId] = useState("");
  const [planCode, setPlanCode] = useState("ova_quarterly");
  const [notes, setNotes] = useState("");
  const [issuedKey, setIssuedKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState<{ licenseId: string; kind: OperationKind } | null>(null);
  const [operationPlan, setOperationPlan] = useState<Record<string, string>>({});
  const [operationReason, setOperationReason] = useState<Record<string, string>>({});
  const [busyOperation, setBusyOperation] = useState<string | null>(null);
  const operationKeys = useRef(new Map<string, string>());
  const [historyOpen, setHistoryOpen] = useState<Record<string, boolean>>({});
  const [historyRows, setHistoryRows] = useState<Record<string, LicenseChange[]>>({});

  async function load() {
    const [companyResponse, licenseResponse, planResponse, requestResponse] = await Promise.all([
      fetch("/api/platform/companies", { cache: "no-store" }),
      fetch("/api/platform/licenses", { cache: "no-store" }),
      fetch("/api/licensing/plans", { cache: "no-store" }),
      fetch("/api/platform/license-requests", { cache: "no-store" }),
    ]);
    const [companyData, licenseData, planData, requestData] = await Promise.all([
      companyResponse.json(), licenseResponse.json(), planResponse.json(), requestResponse.json(),
    ]);
    if (!companyResponse.ok || !licenseResponse.ok || !planResponse.ok || !requestResponse.ok) {
      throw new Error("Subscription administration data could not be loaded.");
    }
    const nextCompanies = companyData.companies || [];
    const nextLicenses = licenseData.licenses || [];
    setCompanies(nextCompanies);
    setLicenses(nextLicenses);
    setRequests(requestData.requests || []);
    setPlans((planData.plans || []).map((item: any) => ({
      code: item.code, name: item.name, duration_months: item.durationMonths,
    })));
    const eligible = nextCompanies.filter((company: Company) => !nextLicenses.some((license: License) => license.company_id === company.id));
    if (!companyId || !eligible.some((company: Company) => company.id === companyId)) {
      setCompanyId(eligible[0]?.id || "");
    }
  }

  useEffect(() => {
    load().catch((reason) => setError(reason instanceof Error ? reason.message : "Subscription data could not be loaded."));
  }, []);

  async function issueNew(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    setIssuedKey("");
    try {
      const response = await fetch("/api/platform/licenses", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId, planCode, notes }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Company licence could not be issued.");
      setIssuedKey(data.licenseKey || "");
      setNotice("New company-wide subscription issued for " + data.company.display_name + ". Expires " + formatDate(data.license.expires_at) + ".");
      setNotes("");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Licence issue failed.");
    } finally {
      setBusy(false);
    }
  }

  async function applyOperation(license: License, kind: OperationKind) {
    const reason = (operationReason[license.id] || "").trim();
    const selectedPlan = operationPlan[license.id] || license.plan_code;
    if (reason.length < 10) {
      setError("Enter a reason of at least 10 characters for the audit record.");
      return;
    }
    if ((kind === "renew" || kind === "correct_term") && !plans.some((plan) => plan.code === selectedPlan)) {
      setError("Select a valid subscription term.");
      return;
    }
    const operationKey = license.id + ":" + kind + ":" + selectedPlan + ":" + reason;
    const idempotencyKey = operationKeys.current.get(operationKey) || crypto.randomUUID();
    operationKeys.current.set(operationKey, idempotencyKey);
    setBusyOperation(license.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/platform/licenses/" + license.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: kind, planCode: selectedPlan, reason, idempotencyKey,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Licence operation failed.");
      operationKeys.current.delete(operationKey);
      if (data.license?.expires_at) {
        setNotice((kind === "renew" ? "Subscription renewed. " : kind === "correct_term" ? "Original subscription term corrected. " : "Last term change rolled back. ") +
          "New expiry: " + formatDate(data.license.expires_at) + ".");
      } else {
        setNotice("Licence operation completed.");
      }
      setOperation(null);
      setOperationReason((current) => ({ ...current, [license.id]: "" }));
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Licence operation failed. Retry the same operation; its idempotency key is retained.");
    } finally {
      setBusyOperation(null);
    }
  }

  async function simpleAction(license: License, action: string) {
    setError("");
    setNotice("");
    setBusyOperation(license.id);
    try {
      const response = await fetch("/api/platform/licenses/" + license.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Licence action failed.");
      setNotice(action === "reset_activation" ? "OVA installation binding reset." : "Licence status updated.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Licence action failed.");
    } finally {
      setBusyOperation(null);
    }
  }

  async function toggleHistory(licenseId: string) {
    if (historyOpen[licenseId]) {
      setHistoryOpen((current) => ({ ...current, [licenseId]: false }));
      return;
    }
    try {
      if (!historyRows[licenseId]) {
        const response = await fetch("/api/platform/licenses/" + licenseId, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Licence history could not be loaded.");
        setHistoryRows((current) => ({ ...current, [licenseId]: data.history || [] }));
      }
      setHistoryOpen((current) => ({ ...current, [licenseId]: true }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Licence history could not be loaded.");
    }
  }

  async function review(request: LicenseRequest, status: "reviewed" | "declined") {
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/platform/license-requests/" + request.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Request review could not be saved.");
      setNotice(status === "reviewed" ? "Company licence request marked as reviewed." : "Company licence request declined.");
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Request review failed.");
    }
  }

  const available = useMemo(() => licenses.filter((license) => license.status === "active" && new Date(license.expires_at) > new Date()).length, [licenses]);
  const pendingCount = requests.filter((request) => request.status === "pending").length;
  const eligibleCompanies = companies.filter((company) => !licenses.some((license) => license.company_id === company.id));

  return <div className="space-y-7">
    <div>
      <p className="marketing-eyebrow">Subscription control</p>
      <h1 className="mt-3 text-2xl font-semibold text-white">Company subscriptions.</h1>
      <p className="mt-2 text-xs leading-6 text-slate-400">Each company has one subscription and one OVA activation. Every registered operating location is covered by that company licence.</p>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="platform-stat"><span>Company subscriptions</span><b>{licenses.length}</b></div>
      <div className="platform-stat"><span>Currently active</span><b>{available}</b></div>
      <div className="platform-stat"><span>Requests awaiting review</span><b>{pendingCount}</b></div>
    </div>
    {error && <p className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}
    {notice && <p className="rounded-xl bg-blue-500/10 p-3 text-xs text-blue-200">{notice}</p>}

    <section className="platform-card space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div><h2 className="text-sm font-semibold text-white">Customer company licence requests</h2><p className="mt-1 text-[10px] text-slate-500">Requests submitted from authenticated customer portals.</p></div>
        <button onClick={() => load().catch((reason) => setError(reason.message))} aria-label="Refresh licence requests" className="rounded-full border border-white/10 p-2 text-slate-400"><RefreshCw className="h-3.5 w-3.5" /></button>
      </div>
      <div className="space-y-3">
        {requests.map((request) => <article key={request.id} className="rounded-xl border border-white/10 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><b className="text-sm text-white">{request.company_name}</b><span className={"platform-badge " + (request.status === "pending" ? "active" : "")}>{request.status}</span></div><p className="mt-1 text-[10px] text-slate-400">{request.legal_name} · {request.contact_email}</p><p className="mt-1 text-[10px] text-slate-500">Requested by {request.requester_name || request.contact_name || "Company user"} · {formatDate(request.created_at)}</p></div>
            <div className="text-right"><b className="text-xs text-white">{request.plan_name}</b><p className="text-[10px] text-slate-500">{request.duration_months} months · one company licence</p></div>
          </div>
          <div className="mt-3"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Operating locations covered</p><div className="mt-2 flex flex-wrap gap-1.5">{(request.operating_locations || []).map((location, index) => <span key={index} className="rounded-full bg-white/5 px-2.5 py-1 text-[10px] text-slate-300">{location.name}{location.location ? " · " + location.location : ""}</span>)}</div></div>
          {request.message && <p className="mt-3 whitespace-pre-wrap text-[11px] leading-5 text-slate-400">{request.message}</p>}
          {request.review_notes && <p className="mt-2 text-[10px] text-slate-500">Review note: {request.review_notes}</p>}
          {request.status === "pending" && <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => review(request, "reviewed")} className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3.5 py-2 text-[10px] font-semibold text-white"><CheckCircle2 className="h-3.5 w-3.5" /> Mark reviewed</button><button onClick={() => review(request, "declined")} className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3.5 py-2 text-[10px] font-semibold text-slate-300"><XCircle className="h-3.5 w-3.5" /> Decline request</button></div>}
        </article>)}
        {!requests.length && <p className="text-xs text-slate-500">No company licence requests have been submitted.</p>}
      </div>
    </section>

    <form onSubmit={issueNew} className="platform-card space-y-4">
      <div className="flex items-center gap-2"><FileKey className="h-4 w-4 text-blue-400" /><h2 className="text-sm font-semibold text-white">Issue a new company-wide licence</h2></div>
      <p className="text-[11px] leading-5 text-slate-400">This action only creates a first subscription. Existing companies must use the separate Renew action below; repeated issue submissions are rejected.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-[10px] font-semibold text-slate-400">Company<select required value={companyId} onChange={(event) => setCompanyId(event.target.value)} className="platform-input mt-2"><option value="">Select company</option>{eligibleCompanies.map((company) => <option key={company.id} value={company.id}>{company.display_name}</option>)}</select></label>
        <label className="text-[10px] font-semibold text-slate-400">Initial subscription term<select required value={planCode} onChange={(event) => setPlanCode(event.target.value)} className="platform-input mt-2">{plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name} ({plan.duration_months} months)</option>)}</select></label>
      </div>
      <label className="block text-[10px] font-semibold text-slate-400">Internal notes<textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={2} className="platform-input mt-2" /></label>
      <button disabled={busy || !companyId || !eligibleCompanies.length} className="min-h-11 rounded-full bg-blue-600 px-5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Issuing…" : "Issue new company licence"}</button>
      {!eligibleCompanies.length && <p className="text-[10px] text-slate-500">Every listed company already has a subscription. Use Renew in the company licence register.</p>}
      {issuedKey && <div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4"><div className="flex items-center gap-2 text-xs font-semibold text-blue-200"><ShieldCheck className="h-4 w-4" /> Company activation key</div><code className="mt-3 block break-all rounded-lg bg-black/30 p-3 text-sm text-white">{issuedKey}</code><button type="button" onClick={() => void navigator.clipboard.writeText(issuedKey)} className="mt-3 inline-flex items-center gap-2 text-[10px] font-semibold text-blue-300"><Copy className="h-3.5 w-3.5" /> Copy key</button><p className="mt-2 text-[10px] leading-5 text-slate-400">This one activation covers every registered operating location for the company. The key is displayed only once.</p></div>}
    </form>

    <section className="platform-card">
      <div className="flex items-center justify-between"><h2 className="text-sm font-semibold text-white">Company licence register</h2><button onClick={() => load().catch((reason) => setError(reason.message))} className="rounded-full border border-white/10 p-2 text-slate-400"><RefreshCw className="h-3.5 w-3.5" /></button></div>
      <div className="mt-4 space-y-2">
        {licenses.map((license) => <article key={license.id} className="platform-list-row flex-wrap">
          <div className="min-w-0 flex-1">
            <b>{license.company_name}</b>
            <p>{license.plan_name} · {license.operating_locations?.length || 0} operating locations · expires {formatDate(license.expires_at)} · {license.installation_id ? "OVA activated" : "Awaiting activation"}</p>
            {license.last_change_action && <p className="mt-1 text-[10px] text-slate-500">Latest term change: {license.last_change_action.replaceAll("_", " ")} · {license.last_change_reason}</p>}
          </div>
          <span className={"platform-badge " + (license.status === "active" ? "active" : "")}>{license.status}</span>
          <div className="flex flex-wrap gap-1">
            {license.status !== "revoked" && <>
              <button onClick={() => { setOperation({ licenseId: license.id, kind: "renew" }); setOperationPlan((current) => ({ ...current, [license.id]: license.plan_code })); }} className="platform-mini-btn">Renew</button>
              <button onClick={() => { setOperation({ licenseId: license.id, kind: "correct_term" }); setOperationPlan((current) => ({ ...current, [license.id]: license.plan_code })); }} className="platform-mini-btn">Correct term</button>
              {license.can_rollback && <button onClick={() => setOperation({ licenseId: license.id, kind: "rollback_change" })} className="platform-mini-btn inline-flex items-center gap-1"><Undo2 className="h-3 w-3" /> Undo last change</button>}
              <button onClick={() => simpleAction(license, license.status === "suspended" ? "activate" : "suspend")} className="platform-mini-btn">{license.status === "suspended" ? "Activate" : "Suspend"}</button>
              {license.installation_id && <button onClick={() => simpleAction(license, "reset_activation")} className="platform-mini-btn">Reset OVA binding</button>}
            </>}
            <button onClick={() => toggleHistory(license.id)} className="platform-mini-btn">{historyOpen[license.id] ? "Hide history" : "History"}</button>
          </div>
          {operation?.licenseId === license.id && <div className="w-full rounded-xl border border-white/10 bg-black/20 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-white">
              {operation.kind === "renew" ? <CalendarClock className="h-4 w-4 text-blue-300" /> : operation.kind === "correct_term" ? <PencilLine className="h-4 w-4 text-blue-300" /> : <Undo2 className="h-4 w-4 text-blue-300" />}
              {operation.kind === "renew" ? "Renew subscription" : operation.kind === "correct_term" ? "Correct original term" : "Undo last term change"}
            </div>
            {operation.kind === "renew" && <p className="mt-2 text-[11px] leading-5 text-slate-400">This adds the selected plan duration to the current expiry date (or today if the subscription has expired). Current expiry: {formatDate(license.expires_at)}.</p>}
            {operation.kind === "correct_term" && <p className="mt-2 text-[11px] leading-5 text-amber-200">This replaces the expiry using the original start date, rather than adding months. Current expiry: {formatDate(license.expires_at)}. Proposed expiry: {addMonthsClamped(license.starts_at, plans.find((plan) => plan.code === (operationPlan[license.id] || license.plan_code))?.duration_months || 0)}.</p>}
            {operation.kind === "rollback_change" && <p className="mt-2 text-[11px] leading-5 text-slate-400">This restores the plan and expiry immediately before the latest term change. It is available only while that change remains the latest unchanged operation. Current expiry: {formatDate(license.expires_at)}; previous expiry: {license.previous_expires_at ? formatDate(license.previous_expires_at) : "Unavailable"}.</p>}
            {(operation.kind === "renew" || operation.kind === "correct_term") && <label className="mt-3 block text-[10px] font-semibold text-slate-400">Plan / term<select value={operationPlan[license.id] || license.plan_code} onChange={(event) => setOperationPlan((current) => ({ ...current, [license.id]: event.target.value }))} className="platform-input mt-2">{plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name} ({plan.duration_months} months)</option>)}</select></label>}
            <label className="mt-3 block text-[10px] font-semibold text-slate-400">Required audit reason<textarea rows={2} minLength={10} value={operationReason[license.id] || ""} onChange={(event) => setOperationReason((current) => ({ ...current, [license.id]: event.target.value }))} placeholder="Explain why this subscription change is required…" className="platform-input mt-2" /></label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button disabled={busyOperation === license.id || (operationReason[license.id] || "").trim().length < 10} onClick={() => applyOperation(license, operation.kind)} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold text-white disabled:opacity-40">{busyOperation === license.id ? "Saving…" : operation.kind === "renew" ? "Confirm renewal" : operation.kind === "correct_term" ? "Apply term correction" : "Undo latest term change"}</button>
              <button disabled={busyOperation === license.id} onClick={() => setOperation(null)} className="rounded-full border border-white/10 px-4 py-2 text-[10px] font-semibold text-slate-300">Cancel</button>
            </div>
          </div>}
          {historyOpen[license.id] && <div className="w-full rounded-xl border border-white/10 bg-black/20 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Licence term change history</p>
            <div className="mt-3 space-y-2">
              {(historyRows[license.id] || []).map((change) => <div key={change.id} className="rounded-lg bg-white/[0.03] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2"><b className="text-[11px] text-white">{change.action.replaceAll("_", " ")}</b><span className="text-[10px] text-slate-500">{formatDate(change.created_at)}</span></div>
                <p className="mt-1 text-[10px] text-slate-400">{change.previous_plan_code} → {change.new_plan_code} · {formatDate(change.previous_expires_at)} → {formatDate(change.new_expires_at)}</p>
                <p className="mt-1 whitespace-pre-wrap text-[10px] leading-5 text-slate-500">{change.reason}</p>
                {change.reverses_event_id && <p className="mt-1 text-[10px] text-blue-300">Reverses change #{change.reverses_event_id}</p>}
              </div>)}
              {!(historyRows[license.id] || []).length && <p className="text-[10px] text-slate-500">No term changes recorded yet.</p>}
            </div>
          </div>}
        </article>)}
        {!licenses.length && <p className="text-xs text-slate-500">No company subscriptions have been issued yet.</p>}
      </div>
    </section>
  </div>;
}
