import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Building2, ClipboardCheck, ShieldCheck } from "lucide-react";
import { SignInForm, type SignInAudience } from "@/components/SignInForm";

const copy:Record<SignInAudience,{eyebrow:string;title:string;subtitle:string;description:string;icon:"demo"|"portal"|"platform"}>={
 demo:{
  eyebrow:"Read-only product evaluation",
  title:"Explore the ANERP OVA experience.",
  subtitle:"Evaluation workspace sign-in",
  description:"This online workspace is a guided evaluation using synthetic test-company data and role-scoped workflow actions. It is not a hosted production ERP and cannot change customer OVA records or ledgers.",
  icon:"demo",
 },
 portal:{
  eyebrow:"Licensed customer services",
  title:"Manage your ANERP subscription.",
  subtitle:"Customer portal sign-in",
  description:"Company billing and authorised portal users can manage the company-wide subscription, review payments, upload deposit receipts and follow support tickets. Your ERP itself runs on your own on-premises OVA.",
  icon:"portal",
 },
 platform:{
  eyebrow:"Restricted platform operations",
  title:"ANERP platform administration.",
  subtitle:"Super-admin and delegated support sign-in",
  description:"This separate console is reserved for ANERP platform super-admins and specifically authorised support sub-admins. It is not a company ERP login.",
  icon:"platform",
 },
};

function evaluationDepartment(email:string): string {
 const prefix=email.split(".")[0];
 const departments:Record<string,string>={
  evaluation:"Company Administration",employee:"Operations",finance:"Finance",payroll:"Finance",
  sales:"Sales",procurement:"Procurement",purchasing:"Procurement",hr:"Human Resources",
  inventory:"Inventory",logistics:"Logistics",warehouse:"Warehouse",marketing:"Marketing",
  merchandising:"Merchandising",retail:"Retail",pos:"Point of Sale",it:"IT",audit:"Audit"
 };
 return departments[prefix]??"Operations";
}

const evaluationAccounts = [
 { role: "Test Company Administrator · read only", email: "evaluation.admin@anerp.test" },
 { role: "Employee Self-Service", access: "Leave requests", email: "employee.selfservice@anerp.test" },
 { role: "Finance HOD", email: "finance.hod@anerp.test" },
 { role: "Finance Manager", access: "General Ledger", email: "finance.manager.gl@anerp.test" },
 { role: "Finance Manager", access: "Accounts Payable", email: "finance.manager.ap@anerp.test" },
 { role: "Finance AR Staff", email: "finance.ar.staff@anerp.test" },
 { role: "Finance AP Staff", email: "finance.ap.staff@anerp.test" },
 { role: "Finance GL Staff", email: "finance.gl.staff@anerp.test" },
 { role: "Accountant", email: "finance.accountant@anerp.test" },
 { role: "Payroll HOD", email: "payroll.hod@anerp.test" },
 { role: "Payroll Manager", email: "payroll.manager@anerp.test" },
 { role: "Payroll Staff", email: "payroll.staff@anerp.test" },
 { role: "Payroll Staff", access: "Finance read-only panels", email: "payroll.finance@anerp.test" },
 { role: "Sales Regional Manager", email: "sales.rsm@anerp.test" },
 { role: "Sales Manager", email: "sales.manager@anerp.test" },
 { role: "Sales Staff", email: "sales.staff@anerp.test" },
 { role: "Sales Staff", access: "Finance read-only panels", email: "sales.finance@anerp.test" },
 { role: "Procurement HOD", email: "procurement.hod@anerp.test" },
 { role: "Procurement Manager", email: "procurement.manager@anerp.test" },
 { role: "Purchasing Staff", email: "purchasing.staff@anerp.test" },
 { role: "HR HOD", email: "hr.hod@anerp.test" },
 { role: "HR Manager", email: "hr.manager@anerp.test" },
 { role: "HR Staff", email: "hr.staff@anerp.test" },
 { role: "Inventory Manager", email: "inventory.manager@anerp.test" },
 { role: "Logistics HOD", email: "logistics.hod@anerp.test" },
 { role: "Logistics Manager", email: "logistics.manager@anerp.test" },
 { role: "Logistics Staff", email: "logistics.staff@anerp.test" },
 { role: "Marketing HOD", email: "marketing.hod@anerp.test" },
 { role: "Marketing Manager", email: "marketing.manager@anerp.test" },
 { role: "Marketing Staff", email: "marketing.staff@anerp.test" },
 { role: "Retail HOD", email: "retail.hod@anerp.test" },
 { role: "Retail Manager", email: "retail.manager@anerp.test" },
 { role: "Retail Assistant Manager", email: "retail.assistant.manager@anerp.test" },
 { role: "Retail Supervisor", email: "retail.supervisor@anerp.test" },
 { role: "Retail Staff", email: "retail.staff@anerp.test" },
 { role: "Retail Merchandising Staff", email: "retail.merchandising.staff@anerp.test" },
 { role: "Retail Stock Controller", email: "retail.stock.controller@anerp.test" },
 { role: "Retail Returns Officer", email: "retail.returns@anerp.test" },
 { role: "POS Manager", email: "pos.manager@anerp.test" },
 { role: "POS Supervisor", email: "pos.supervisor@anerp.test" },
 { role: "Senior Cashier", email: "pos.senior.cashier@anerp.test" },
 { role: "POS Cashier", email: "pos.cashier@anerp.test" },
 { role: "POS Auditor · read only", email: "pos.auditor@anerp.test" },

 { role: "Warehouse Staff", email: "warehouse.staff@anerp.test" },
 { role: "Warehouse HOD", email: "warehouse.hod@anerp.test" },
 { role: "Warehouse Manager", email: "warehouse.manager@anerp.test" },
 { role: "IT HOD", email: "it.hod@anerp.test" },
 { role: "IT Manager", email: "it.manager@anerp.test" },
 { role: "IT Staff · read only", email: "it.staff@anerp.test" },
 { role: "Audit HOD · read only", email: "audit.hod@anerp.test" },
 { role: "Audit Manager · read only", email: "audit.manager@anerp.test" },
 { role: "Audit Staff · read only", email: "audit.staff@anerp.test" },
];

export function SignInPageShell({audience,googleEnabled=false,linkedinEnabled=false,callbackUrl}:{audience:SignInAudience;googleEnabled?:boolean;linkedinEnabled?:boolean;callbackUrl?:string}){
 const c=copy[audience];
 const Icon=audience==="demo"?ClipboardCheck:audience==="portal"?Building2:ShieldCheck;
 return <main className="auth-root grid min-h-screen min-w-0 overflow-x-clip bg-white lg:grid-cols-[1.05fr_.95fr]">
  <section className="relative hidden overflow-hidden bg-[#090e19] px-12 py-12 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
   <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_38%_34%,rgba(37,99,235,.28),transparent_48%)]"/>
   <div className="absolute inset-0 app-grid opacity-20"/>
   <Link href="/" className="relative z-10 flex items-center gap-3"><Image src="/anerplogo.svg" alt="ANERP" width={40} height={40} priority className="h-10 w-10 object-contain brightness-0 invert"/><span className="font-semibold tracking-tight">ANERP</span></Link>
   <div className="relative z-10 max-w-xl pb-12">
    <p className="text-xs font-semibold uppercase tracking-[.2em] text-blue-300">{c.eyebrow}</p>
    <h1 className="mt-5 text-5xl font-semibold leading-[1.08] tracking-[-.05em]">{c.title}</h1>
    <p className="mt-6 max-w-lg text-sm leading-7 text-slate-300">{c.description}</p>
    <div className="mt-10 flex items-center gap-3 text-xs text-slate-300"><Icon className="h-4 w-4 text-blue-300"/>{audience==="demo"?"Synthetic data · No production records":audience==="portal"?"Separate from the on-premises ERP":"Role-restricted central administration"}</div>
   </div>
   <div className="relative z-10 text-[11px] text-slate-500">ANERP · On-premises ERP for Papua New Guinea businesses</div>
  </section>
  <section className="flex min-w-0 items-center justify-center px-5 py-9 sm:px-10">
   <div className="w-full min-w-0 max-w-[440px]">
    <Link href="/" className="mb-9 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft className="h-4 w-4"/>Back to ANERP</Link>
    <div className="mb-8 flex items-center gap-3 lg:hidden"><Image src="/anerplogo.svg" alt="ANERP" width={40} height={40} priority className="h-10 w-10 object-contain"/><div><div className="text-2xl font-bold tracking-tight text-slate-900">ANERP</div><p className="mt-0.5 text-xs text-slate-500">On-premises ERP · PNG</p></div></div>
    <div className="mb-7"><div className="text-xs font-semibold uppercase tracking-[.18em] text-blue-600">{c.eyebrow}</div><h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{c.subtitle}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{audience==="demo"?"Sign in with your issued evaluation account.":audience==="portal"?"Use the customer portal credentials created for your company.":"Use your restricted ANERP platform staff credentials."}</p></div>
    <SignInForm audience={audience} googleEnabled={googleEnabled} linkedinEnabled={linkedinEnabled} callbackUrl={callbackUrl}/>
    {audience==="demo"&&<section className="mt-7 w-full min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white">
     <div className="border-b border-slate-100 bg-slate-50 px-4 py-3">
      <p className="text-xs font-semibold text-slate-800">Evaluation test accounts</p>
      <p className="mt-1 text-[11px] text-slate-500">Kumul Trade &amp; Logistics · synthetic test company · 3 branches</p>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className="font-medium text-slate-600">Shared password</span><code className="rounded-lg bg-white px-2.5 py-1.5 font-semibold text-blue-700">ANERP-Eval-2026!</code></div>
     </div>
     <div className="max-h-[420px] w-full min-w-0 max-w-full overflow-x-hidden overflow-y-auto">
      <table className="w-full min-w-0 table-fixed text-left text-[11px]">
       <colgroup><col className="w-[19%]"/><col className="w-[25%]"/><col className="w-[25%]"/><col className="w-[31%]"/></colgroup>
       <thead className="sticky top-0 bg-white text-[9px] uppercase tracking-wider text-slate-400"><tr><th className="break-words px-2 py-2.5 font-semibold sm:px-3">Department</th><th className="break-words px-2 py-2.5 font-semibold sm:px-3">Role / position</th><th className="break-words px-2 py-2.5 font-semibold sm:px-3">Access scope</th><th className="break-words px-2 py-2.5 font-semibold sm:px-3">Login email</th></tr></thead>
       <tbody className="divide-y divide-slate-100">
        {evaluationAccounts.map((account)=><tr key={account.email}><td className="break-words px-2 py-2.5 font-semibold text-slate-500 sm:px-3">{evaluationDepartment(account.email)}</td><td className="break-words px-2 py-2.5 font-medium text-slate-700 sm:px-3">{account.role}</td><td className="break-words px-2 py-2.5 text-slate-500 sm:px-3">{account.access ?? "Standard role permissions"}</td><td className="break-all px-2 py-2.5 font-mono text-[10px] text-slate-500 sm:px-3">{account.email}</td></tr>)}
       </tbody>
      </table>
     </div>
     <p className="border-t border-slate-100 px-4 py-3 text-[10px] leading-5 text-slate-500">The administrator account is read-only. Employee accounts can use only the synthetic workflow actions allowed by their assigned role. These public credentials are for evaluation only; do not reuse them for real accounts.</p>
    </section>}
    {audience==="demo"&&<div className="mt-7 rounded-xl border border-blue-100 bg-blue-50/70 p-4"><p className="text-xs font-semibold text-slate-800">Need a separate evaluation account?</p><p className="mt-2 text-xs leading-5 text-slate-600">The test accounts above are ready to use. Request a separate time-limited login for another team member or a different evaluation role.</p><Link href="/demo/request-access" className="mt-3 inline-flex text-xs font-semibold text-blue-700">Request evaluation access</Link></div>}
    {audience==="portal"&&<div className="mt-7 rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-xs leading-5 text-slate-600">Need an ANERP subscription? <Link href="/portal/request-license" className="font-semibold text-blue-700">Request a company licence</Link>. One subscription covers the whole company.</p><p className="mt-2 text-xs text-slate-500">Want to see the product before purchasing? <Link href="/demo/signin" className="font-semibold text-blue-700">Open the role-based evaluation</Link>.</p></div>}
    {audience==="platform"&&<p className="mt-7 text-center text-[10px] leading-5 text-slate-400">Platform access is not self-service. Contact the ANERP owner to be provisioned or receive delegated support permissions.</p>}
   </div>
  </section>
 </main>;
}
