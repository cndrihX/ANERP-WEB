import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardShell } from "@/components/DashboardShell";
import {
  DEMO_MODULES,
  DEMO_ROLE_PROFILES,
  getDemoNavigation,
  getDemoRoleLabel,
  canViewSensitiveDemoData,
  isDemoReadOnlyRole,
  getDemoAllowedActions,
} from "@/lib/access-control";
import { Check, LockKeyhole, ShieldCheck, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Demo access & role hierarchy" };

export default async function DemoAccessPage({ searchParams }: { searchParams: Promise<{ restricted?: string }> }) {
  const session = await auth();
  if (!session?.user?.companyId || !session.user.isDemo) redirect("/demo/signin");
  const params = await searchParams;
  const roleCode = session.user.roleCode || "viewer";
  const navigation = getDemoNavigation(roleCode);
  const canViewSensitive = canViewSensitiveDemoData(roleCode);
  const readOnly = isDemoReadOnlyRole(roleCode);
  const allowedActions = Array.from(new Set(["finance","payroll","sales","procurement","hr","inventory"].flatMap((module) => getDemoAllowedActions(roleCode,module)).concat(getDemoAllowedActions(roleCode,"hr","leave"))));
  const accessible = new Set(navigation.flatMap((module) => module.visibleSubmodules.map((submodule) => submodule.href)));

  return (
    <DashboardShell companyName={session.user.companyName || "Synthetic demo company"} userName={session.user.name || "Demo user"} roleCode={roleCode}>
      <div className="mb-7">
        <div className="text-xs font-medium text-slate-400">Company workspace / Account</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">Demo access & role hierarchy</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-500">This hierarchy mirrors the ANERP OVA module catalogue and shows the selected test role’s read and workflow permissions.</p>
      </div>
      {params.restricted === "1" && <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">That module or submodule is not included in this demo role. Its route remains protected server-side.</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><ShieldCheck className="h-5 w-5"/></span><div><div className="text-sm font-semibold text-slate-900">{getDemoRoleLabel(roleCode)}</div><div className="mt-1 text-xs text-slate-500">{session.user.email}</div></div></div>
          <div className="mt-5 space-y-3 text-xs">
            <div className="flex justify-between gap-3"><span className="text-slate-500">Company</span><span className="text-right font-semibold text-slate-800">{session.user.companyName}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Role code</span><span className="font-mono text-[11px] text-slate-700">{roleCode}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Environment</span><span className="font-semibold text-blue-700">Synthetic demo tenant</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Workflow actions</span><span className="font-semibold text-blue-700">{readOnly ? "Read only" : allowedActions.length ? `${allowedActions.length} role-granted action(s)` : "No write actions assigned"}</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Role editing</span><span className="font-semibold text-rose-600">Not exposed</span></div>
            <div className="flex justify-between gap-3"><span className="text-slate-500">Overview sensitive fields</span><span className="font-semibold text-slate-700">{canViewSensitive ? "Visible to demo owner/admin" : "Restricted"}</span></div>
          </div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600"><LockKeyhole className="h-5 w-5"/></span><div><div className="text-sm font-semibold text-slate-900">Your module access</div><div className="mt-1 text-xs text-slate-500">Each submodule is checked against its OVA-aligned view permission.</div></div></div>
          <div className="mt-5 space-y-4">
            {DEMO_MODULES.map((module) => {
              const visible = module.submodules.filter((submodule) => accessible.has(submodule.href));
              return (
                <div key={module.key} className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-slate-800">{module.label}</span><span className="text-[10px] font-medium text-slate-500">{visible.length}/{module.submodules.length} available</span></div>
                  <div className="mt-2 space-y-1.5">
                    {module.submodules.map((submodule) => {
                      const allowed = accessible.has(submodule.href);
                      return (
                        <div key={submodule.key} className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] ${allowed ? "bg-white text-slate-700" : "text-slate-400"}`}>
                          {allowed ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600"/> : <LockKeyhole className="h-3.5 w-3.5 shrink-0 text-slate-300"/>}
                          <span className="min-w-0 flex-1">{submodule.label}</span>
                          {allowed ? <Link href={submodule.href} className="font-semibold text-blue-700">Open</Link> : <span className="text-[10px]">Restricted</span>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-slate-900">How staff receive module access in the live OVA</h2>
        <p className="mt-1 text-xs leading-5 text-slate-500">This demo shows the resulting role-based route visibility. The actual staff onboarding and permission assignment happen inside the customer's ANERP OVA.</p>
        <ol className="mt-4 grid gap-3 text-xs leading-5 text-slate-600 md:grid-cols-2">
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-semibold text-slate-800">1. Company Administration invites the staff member.</span><br/>The administrator must select a system access role such as HR Staff, HR Manager, HR HOD, Payroll Manager or Payroll HOD before sending the invitation.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-semibold text-slate-800">2. The accepted membership receives that role.</span><br/>The registered role permissions control both visible module/submodule navigation and server-side route authorization.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-semibold text-slate-800">3. HR links the login to an employee record.</span><br/>The HR employee profile is separate from the login account. Linking it displays the membership's current role but does not change that role.</li>
          <li className="rounded-xl bg-slate-50 p-3"><span className="font-semibold text-slate-800">4. Department and job title do not grant access.</span><br/>An employee record without an active linked company login has no ERP sign-in or module access. Change the role in Company Administration to change route access.</li>
        </ol>
        <p className="mt-3 text-xs leading-5 text-slate-500">This test dashboard cannot change live OVA users, roles or memberships. Staff workflow actions, where available, write only to the separate evaluation action ledger. The Test Company Administrator remains read-only.</p>
      </section>

      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4"><h2 className="text-sm font-semibold text-slate-900">Baseline OVA role hierarchy</h2><p className="mt-1 text-xs text-slate-500">These are the default role templates shipped in the OVA permission map. Company administrators can customise names, descriptions and registered permission grants in the live OVA.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Object.entries(DEMO_ROLE_PROFILES).map(([code, profile]) => (
            <article key={code} className={`rounded-xl border p-3 ${code === roleCode ? "border-blue-200 bg-blue-50/60" : "border-slate-100 bg-slate-50"}`}>
              <div className="flex items-start justify-between gap-2"><h3 className="text-xs font-semibold text-slate-800">{profile.label}</h3>{code === roleCode && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-semibold text-blue-700">Current role</span>}</div>
              <p className="mt-1 text-[10px] leading-5 text-slate-500">{profile.description}</p>
              <p className="mt-2 text-[10px] text-slate-400">{profile.permissions.includes("*") ? "All registered permissions" : `${profile.permissions.length} mapped permission(s)`}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
        <div className="mb-2 text-xs font-semibold text-blue-950">Read-only and data boundary</div>
        <p className="text-xs leading-6 text-blue-800">This dashboard uses synthetic company records in the separate web-platform database. It does not authenticate against a customer's ESXi Laravel OVA, read production ERP data, or write to live ledgers. Source fixtures remain read-only; staff can use only the isolated role-authorised evaluation workflow ledger. Customer-specific custom roles are defined in that customer's OVA and are not synchronised to this sample tenant.</p>
        <p className="mt-3 text-xs leading-6 text-blue-800">Sensitive demo fields are filtered by module as well as role. For example, finance values require finance.view, HR employee details require hr.view, and payroll amounts require payroll.view. The Test Company Administrator can review the seeded data but cannot change workflow records.</p>
        <Link href="/" className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900">Return to public homepage <ArrowUpRight className="h-3 w-3"/></Link>
      </div>
    </DashboardShell>
  );
}
