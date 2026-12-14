"use client";

import { useEffect,useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import { PortalUserManagement } from "@/components/PortalUserManagement";
import { ArrowRight,Building2,Clock,FileText,KeyRound,LifeBuoy,LogOut,RefreshCw,Upload,Wallet } from "lucide-react";

type Branch={id:string;branch_code:string;name:string;location:string|null};
type Plan={code:string;name:string;durationMonths:number;price:number|null;currency:string;paypalPrice:number|null;paypalCurrency:string|null};
type License={id:string;status:string;expires_at:string;operating_locations:{code:string;name:string;location:string|null}[];plan_name:string;plan_code:string;duration_months:number;key_available:boolean};
type Payment={id:string;provider:string;status:string;amount:string;currency:string;reference:string|null;plan_name:string;created_at:string;receipt_uploaded:boolean};
type Ticket={id:string;ticket_number:string;subject:string;category:string;priority:string;status:string;billable:boolean;billable_consent:boolean;total_amount:string;currency:string;billing_status:string;created_at:string};
type TicketMessage={id:number;author_type:"portal"|"platform";author_name:string|null;message:string;created_at:string};
type Overview={company:{display_name:string;legal_name:string;contact_email:string;status:string};branches:Branch[];user:{name:string;email:string;roleCode:string}};
const date=(value:string)=>new Date(value).toLocaleDateString("en-PG",{day:"numeric",month:"short",year:"numeric"});
const money=(amount:string,currency:string)=>new Intl.NumberFormat("en-PG",{style:"currency",currency:currency.trim()}).format(Number(amount||0));

export function PortalDashboard(){
 const [overview,setOverview]=useState<Overview|null>(null);
 const [plans,setPlans]=useState<Plan[]>([]);
 const [licenses,setLicenses]=useState<License[]>([]);
 const [payments,setPayments]=useState<Payment[]>([]);
 const [tickets,setTickets]=useState<Ticket[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [planCode,setPlanCode]=useState("ova_annual");
 const [provider,setProvider]=useState("bank_deposit");
 const [receipt,setReceipt]=useState<File|null>(null);
 const [reference,setReference]=useState("");
 const [paymentBusy,setPaymentBusy]=useState(false);
 const [paymentMessage,setPaymentMessage]=useState("");
 const [revealed,setRevealed]=useState<Record<string,string>>({});
 const [ticketForm,setTicketForm]=useState({subject:"",category:"general",priority:"normal",branchId:"",description:"",billable:false,consent:false});
 const [ticketBusy,setTicketBusy]=useState(false);
 const [ticketMessage,setTicketMessage]=useState("");
 const [paymentAvailability,setPaymentAvailability]=useState({bankDeposit:true,stripe:false,paypal:false});
 const [billableRate,setBillableRate]=useState<{amount:number|null;currency:string}>({amount:null,currency:"PGK"});
 const [expandedTicketId,setExpandedTicketId]=useState("");
 const [ticketMessages,setTicketMessages]=useState<TicketMessage[]>([]);
 const [ticketMessagesLoading,setTicketMessagesLoading]=useState(false);
 const [ticketReply,setTicketReply]=useState("");
 const [ticketReplyBusy,setTicketReplyBusy]=useState(false);
 const [ticketConsentBusy,setTicketConsentBusy]=useState("");

 async function refresh(){
  setError("");
  try{
   const [o,l,p,t,pl]=await Promise.all([
    fetch("/api/portal/overview",{cache:"no-store"}),
    fetch("/api/portal/licenses",{cache:"no-store"}),
    fetch("/api/portal/payments",{cache:"no-store"}),
    fetch("/api/support/tickets",{cache:"no-store"}),
    fetch("/api/licensing/plans",{cache:"no-store"})
   ]);
   for(const r of [o,l,p,t,pl])if(!r.ok)throw new Error("Some customer portal information could not be loaded.");
   const [od,ld,pd,td,pld]=await Promise.all([o.json(),l.json(),p.json(),t.json(),pl.json()]);
   setOverview(od);setLicenses(ld.licenses||[]);setPayments(pd.payments||[]);setTickets(td.tickets||[]);setPlans(pld.plans||[]);
   const methods=pld.payments||{bankDeposit:true,stripe:false,paypal:false};
   setPaymentAvailability(methods);
   setProvider(current=>(current==="stripe"&&!methods.stripe)||(current==="paypal"&&!methods.paypal)?"bank_deposit":current);
   setBillableRate(td.billableRate||{amount:null,currency:"PGK"});
  }catch(e){setError(e instanceof Error?e.message:"Portal data unavailable.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void refresh();},[]);
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  if(params.get("checkout")!=="cancelled") return;
  const paymentId=params.get("payment_id")||"";
  if(!paymentId){setPaymentMessage("The provider returned a cancelled checkout. No charge was made; refresh your company payment history.");return;}
  void (async()=>{
   try{
    const response=await fetch("/api/portal/checkout/cancel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({paymentId})});
    const data=await response.json();
    if(!response.ok) throw new Error(data.error||"The cancelled checkout could not be reconciled.");
    setPaymentMessage(data.status==="paid"?"The payment was already confirmed by the provider. Your subscription status is being refreshed.":"The checkout was cancelled. You can safely start another purchase.");
    await refresh();
   }catch(error){setError(error instanceof Error?error.message:"The cancelled checkout could not be reconciled.");}
   finally{window.history.replaceState(null,"",window.location.pathname);}
  })();
 },[]);

 async function revealKey(id:string){
  try{
   const r=await fetch("/api/portal/licenses/"+id+"/key",{method:"POST"});
   const d=await r.json();
   if(!r.ok)throw new Error(d.error||"Licence key could not be revealed.");
   setRevealed(old=>({...old,[id]:d.licenseKey}));
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Key unavailable.");}
 }
 async function submitPayment(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setPaymentBusy(true);setPaymentMessage("");setError("");
  try{
   if(selectedPrice===null || !Number.isFinite(selectedPrice) || selectedPrice<=0) throw new Error("The selected plan has no valid price for this payment method.");
   if(provider==="bank_deposit"){
    if(!receipt)throw new Error("Select the deposit receipt file first.");
    const form=new FormData();form.set("planCode",planCode);form.set("receipt",receipt);form.set("reference",reference);
    const r=await fetch("/api/portal/payments/receipt",{method:"POST",body:form});
    const d=await r.json();if(!r.ok)throw new Error(d.error||"Receipt could not be uploaded.");
    setPaymentMessage("Receipt submitted for ANERP verification. The company-wide subscription will be issued after payment approval.");setReceipt(null);setReference("");
    await refresh();
   }else{
    const r=await fetch("/api/portal/checkout",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider,planCode})});
    const d=await r.json();if(!r.ok)throw new Error(d.error||"Checkout could not be started.");
    window.location.assign(d.checkoutUrl);
   }
  }catch(e){setError(e instanceof Error?e.message:"Payment request failed.");}
  finally{setPaymentBusy(false);}
 }
 async function loadTicketMessages(ticketId:string){
  setTicketMessagesLoading(true);setError("");
  try{
   const response=await fetch("/api/support/tickets/"+ticketId+"/messages",{cache:"no-store"});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Ticket conversation could not be loaded.");
   setTicketMessages(data.messages||[]);
  }catch(error){setError(error instanceof Error?error.message:"Ticket conversation could not be loaded.");}
  finally{setTicketMessagesLoading(false);}
 }
 async function toggleTicketMessages(ticketId:string){
  if(expandedTicketId===ticketId){setExpandedTicketId("");setTicketReply("");return;}
  setExpandedTicketId(ticketId);setTicketReply("");await loadTicketMessages(ticketId);
 }
 async function sendTicketReply(event:React.FormEvent<HTMLFormElement>,ticketId:string){
  event.preventDefault();const message=ticketReply.trim();if(message.length<2)return;
  setTicketReplyBusy(true);setError("");
  try{
   const response=await fetch("/api/support/tickets/"+ticketId+"/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Reply could not be sent.");
   setTicketReply("");await loadTicketMessages(ticketId);await refresh();
  }catch(error){setError(error instanceof Error?error.message:"Reply could not be sent.");}
  finally{setTicketReplyBusy(false);}
 }
 async function approveBillableSupport(ticketId:string){
  const rateText=billableRate.amount?money(String(billableRate.amount),billableRate.currency)+" per hour":"the published hourly rate";
  if(!window.confirm("Approve chargeable support for this ticket at "+rateText+"? Billable time is rounded up to the next full hour."))return;
  setTicketConsentBusy(ticketId);setError("");
  try{
   const response=await fetch("/api/support/tickets/"+ticketId+"/billing-consent",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({agreeToBillable:true})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Customer consent could not be recorded.");
   setTicketMessage(data.message||"Your billable support consent has been recorded.");await refresh();
  }catch(error){setError(error instanceof Error?error.message:"Customer consent could not be recorded.");}
  finally{setTicketConsentBusy("");}
 }
 async function submitTicket(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setTicketBusy(true);setTicketMessage("");setError("");
  try{
   const r=await fetch("/api/support/tickets",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    subject:ticketForm.subject,category:ticketForm.category,priority:ticketForm.priority,branchId:ticketForm.branchId||null,
    description:ticketForm.description,billableRequested:ticketForm.billable,agreeBillableHourly:ticketForm.consent
   })});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Ticket could not be created.");
   setTicketMessage("Support ticket #"+d.ticket.ticket_number+" has been created.");
   setTicketForm({subject:"",category:"general",priority:"normal",branchId:"",description:"",billable:false,consent:false});
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Ticket creation failed.");}
  finally{setTicketBusy(false);}
 }
 const selectedPlan=plans.find(p=>p.code===planCode);
 const selectedPrice=selectedPlan?(provider==="paypal"?selectedPlan.paypalPrice:selectedPlan.price):null;
 const selectedCurrency=selectedPlan?(provider==="paypal"?(selectedPlan.paypalCurrency||""):selectedPlan.currency):"";
 const priceReady=selectedPrice!==null&&Number.isFinite(selectedPrice)&&selectedPrice>0&&/^[a-z]{3}$/i.test(selectedCurrency);
 const canPay=overview?.user.roleCode==="company_admin"||overview?.user.roleCode==="billing";
 const canSupport=overview?.user.roleCode==="company_admin"||overview?.user.roleCode==="support";
 return <main className="portal-root min-h-screen bg-[#070809] text-white">
  <header className="border-b border-white/10 bg-[#0b0c0e]"><div className="mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-5 py-4 sm:px-8">
   <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-blue-600/15 text-blue-300"><Building2 className="h-5 w-5"/></div><div><p className="text-[13px] font-semibold">ANERP Customer Portal</p><p className="text-[10px] text-slate-500">{overview?.company.display_name||"Company account"}</p></div></div>
   <div className="flex items-center gap-2"><button onClick={()=>void refresh()} aria-label="Refresh portal" className="rounded-full border border-white/10 p-2 text-slate-400 hover:text-white"><RefreshCw className="h-4 w-4"/></button>{(overview?.user.roleCode==="company_admin"||overview?.user.roleCode==="billing")&&<><Link href="/portal/blueprints" className="rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-2 text-[11px] font-semibold text-blue-300">Blueprint proposal</Link><Link href="/portal/request-license" className="rounded-full bg-blue-600 px-3 py-2 text-[11px] font-semibold text-white">Request licence</Link></>}<button onClick={()=>void signOut({callbackUrl:"/"})} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-2 text-[11px] font-semibold text-slate-300"><LogOut className="h-3.5 w-3.5"/> Sign out</button></div>
  </div></header>
  <div className="mx-auto max-w-[1240px] space-y-8 px-5 py-8 sm:px-8 sm:py-10">
   {error&&<p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}
   {loading?<div className="rounded-2xl border border-white/10 bg-[#101114] p-8 text-sm text-slate-400">Loading your company portal…</div>:<>
    <section className="grid gap-3 sm:grid-cols-3">
     <div className="portal-stat"><span>Company subscription</span><strong>{licenses.some(l=>l.status==="active"&&new Date(l.expires_at)>new Date())?"1":"0"}</strong><small>One subscription covers every operating location</small></div>
     <div className="portal-stat"><span>Subscription status</span><strong>{licenses.some(l=>l.status==="active"&&new Date(l.expires_at)>new Date())?"Active":"Inactive"}</strong><small>Company-wide entitlement</small></div>
     <div className="portal-stat"><span>Open support tickets</span><strong>{tickets.filter(t=>!["resolved","closed"].includes(t.status)).length}</strong><small>Customer support cases</small></div>
    </section>
    {overview?.user.roleCode==="company_admin"&&<PortalUserManagement/>}
    <section className="portal-panel">
     <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold">Company subscription and activation key</h2><p className="mt-1 text-[11px] text-slate-500">Activation keys are displayed once after issue.</p></div><KeyRound className="h-5 w-5 text-blue-400"/></div>
     {licenses.length? <div className="space-y-3">{licenses.map(l=><article key={l.id} className="portal-row">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><strong>{overview?.company.display_name||"Company-wide licence"}</strong><span className="portal-badge">{l.plan_name}</span><span className={"portal-status "+(l.status==="active"?"ok":"warn")}>{l.status}</span></div><p className="mt-1 text-[10px] text-slate-500">Company-wide subscription · Covers {l.operating_locations?.length||overview?.branches.length||0} operating locations · Expires {date(l.expires_at)}</p>
       {revealed[l.id]&&<div className="mt-3 flex flex-wrap items-center gap-2"><code className="rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-[11px] text-blue-200">{revealed[l.id]}</code><button onClick={()=>void navigator.clipboard.writeText(revealed[l.id])} className="text-[10px] font-semibold text-blue-400">Copy</button></div>}
      </div>
      <div>{l.key_available?<button onClick={()=>void revealKey(l.id)} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold text-white">Reveal key once</button>:<span className="text-[10px] text-slate-500">Key already retrieved / not issued</span>}</div>
     </article>)}</div>:<p className="text-[12px] text-slate-500">No company-wide licence has been issued to this company yet.</p>}
    </section>
    {canPay&&<section className="portal-panel">
      <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold">Purchase or renew company subscription</h2><p className="mt-1 text-[11px] text-slate-500">Choose a subscription term for the whole company, including all operating locations.</p></div><Wallet className="h-5 w-5 text-blue-400"/></div>
      <form onSubmit={submitPayment} className="grid gap-4 lg:grid-cols-2">
       <label className="block text-[11px] font-semibold text-slate-300">Subscription plan<select value={planCode} onChange={e=>setPlanCode(e.target.value)} className="portal-input mt-2">{plans.map(p=><option key={p.code} value={p.code}>{p.name} · {p.durationMonths} months</option>)}</select></label>
       <label className="block text-[11px] font-semibold text-slate-300">Payment method<select value={provider} onChange={e=>setProvider(e.target.value)} className="portal-input mt-2"><option value="bank_deposit">Bank deposit — upload receipt</option><option value="stripe" disabled={!paymentAvailability.stripe}>Stripe checkout{paymentAvailability.stripe?"":" (not configured)"}</option><option value="paypal" disabled={!paymentAvailability.paypal}>PayPal checkout{paymentAvailability.paypal?"":" (not configured)"}</option></select></label>
       {selectedPlan&&<p className="text-[12px] font-semibold text-white lg:col-span-2">{priceReady?"Estimated total: "+money(String(selectedPrice),selectedCurrency):"This plan is not priced for the selected payment method. Choose another method or contact ANERP."}</p>}
       {provider==="bank_deposit"?<div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
        <label className="block text-[11px] font-semibold text-slate-300">Deposit receipt (PDF, JPG or PNG, max 5 MB)<input required type="file" accept="application/pdf,image/jpeg,image/png" onChange={e=>setReceipt(e.target.files?.[0]||null)} className="mt-2 block w-full text-xs text-slate-400"/></label>
        <label className="block text-[11px] font-semibold text-slate-300">Bank reference (optional)<input value={reference} onChange={e=>setReference(e.target.value)} className="portal-input mt-2"/></label>
       </div>:<p className="text-[11px] text-slate-500 lg:col-span-2">You will be redirected to the selected payment provider. Your company subscription changes only after ANERP receives confirmed payment.</p>}
       <div className="lg:col-span-2"><button disabled={paymentBusy||!priceReady} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue-600 px-5 text-[11px] font-semibold text-white disabled:opacity-50"><Upload className="h-4 w-4"/>{paymentBusy?"Processing…":provider==="bank_deposit"?"Submit deposit receipt":"Continue to secure checkout"}<ArrowRight className="h-4 w-4"/></button></div>
       {paymentMessage&&<p role="status" className="text-[11px] text-blue-300 lg:col-span-2">{paymentMessage}</p>}
      </form>
    </section>}
    <section className="portal-panel">
     <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold">Payment history</h2><p className="mt-1 text-[11px] text-slate-500">Pending deposits remain inactive until verified.</p></div><Clock className="h-5 w-5 text-blue-400"/></div>
     {payments.length?<div className="space-y-2">{payments.map(p=><div key={p.id} className="portal-row"><div className="min-w-0 flex-1"><strong className="text-[12px]">{p.plan_name}</strong><p className="mt-1 text-[10px] text-slate-500">{p.provider.replace("_"," ")} · {date(p.created_at)}</p></div><span className="text-[12px] font-semibold">{money(p.amount,p.currency)}</span><span className={"portal-status "+(p.status==="paid"?"ok":"warn")}>{p.status}</span></div>)}</div>:<p className="text-[12px] text-slate-500">No payments recorded.</p>}
    </section>
    {canSupport&&<section className="portal-panel">
     <div className="mb-5 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold">Create a support ticket</h2><p className="mt-1 text-[11px] text-slate-500">Choose non-billable support or explicitly agree to hourly charges.</p></div><LifeBuoy className="h-5 w-5 text-blue-400"/></div>
     <form onSubmit={submitTicket} className="grid gap-3 sm:grid-cols-2">
      <label className="block text-[11px] font-semibold text-slate-300">Subject<input required maxLength={200} value={ticketForm.subject} onChange={e=>setTicketForm(x=>({...x,subject:e.target.value}))} className="portal-input mt-2"/></label>
      <label className="block text-[11px] font-semibold text-slate-300">Branch<select value={ticketForm.branchId} onChange={e=>setTicketForm(x=>({...x,branchId:e.target.value}))} className="portal-input mt-2"><option value="">Company-wide</option>{overview?.branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <label className="block text-[11px] font-semibold text-slate-300">Category<select value={ticketForm.category} onChange={e=>setTicketForm(x=>({...x,category:e.target.value}))} className="portal-input mt-2">{["general","installation","licensing","billing","bug","training","feature"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
      <label className="block text-[11px] font-semibold text-slate-300">Priority<select value={ticketForm.priority} onChange={e=>setTicketForm(x=>({...x,priority:e.target.value}))} className="portal-input mt-2">{["low","normal","high","urgent"].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
      <label className="block text-[11px] font-semibold text-slate-300 sm:col-span-2">Description<textarea required minLength={10} maxLength={8000} rows={4} value={ticketForm.description} onChange={e=>setTicketForm(x=>({...x,description:e.target.value}))} className="portal-input mt-2"/></label>
      <label className="flex items-start gap-2 text-[11px] text-slate-400 sm:col-span-2"><input type="checkbox" checked={ticketForm.billable} onChange={e=>setTicketForm(x=>({...x,billable:e.target.checked,consent:false}))} className="mt-0.5"/> I request chargeable support at the hourly rate set by ANERP.</label>
      {ticketForm.billable&&<label className="flex items-start gap-2 text-[11px] text-slate-400 sm:col-span-2"><input type="checkbox" required checked={ticketForm.consent} onChange={e=>setTicketForm(x=>({...x,consent:e.target.checked}))} className="mt-0.5"/> I understand that approved billable time is charged by the hour, rounded up to the next full hour.</label>}
      <div className="sm:col-span-2"><button disabled={ticketBusy} className="min-h-11 rounded-full bg-blue-600 px-5 text-[11px] font-semibold text-white disabled:opacity-50">{ticketBusy?"Submitting…":"Create support ticket"}</button>{ticketMessage&&<p className="mt-2 text-[11px] text-blue-300">{ticketMessage}</p>}</div>
     </form>
    </section>}
    <section className="portal-panel">
     <div className="mb-4 flex items-center justify-between"><div><h2 className="text-[16px] font-semibold">Support tickets</h2><p className="mt-1 text-[11px] text-slate-500">Track progress and review billable time.</p></div><FileText className="h-5 w-5 text-blue-400"/></div>
     {tickets.length?<div className="space-y-3">{tickets.map(t=><article key={t.id} className="portal-row flex-col items-stretch">
      <div className="flex flex-wrap items-start justify-between gap-3">
       <div className="min-w-0 flex-1"><strong className="text-[12px]">#{t.ticket_number} · {t.subject}</strong><p className="mt-1 text-[10px] text-slate-500">{t.category} · {date(t.created_at)} · {t.billable?"Billable":"Non-billable"}</p></div>
       <div className="text-right"><span className="portal-status">{t.status.replace("_"," ")}</span>{t.billable&&<p className="mt-1 text-[10px] text-slate-400">{money(t.total_amount,t.currency)}</p>}</div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
       <button type="button" onClick={()=>void toggleTicketMessages(t.id)} className="text-[11px] font-semibold text-blue-400">{expandedTicketId===t.id?"Hide conversation":"View conversation / reply"}</button>
       {canSupport&&!t.billable&&!t.billable_consent&&<button type="button" disabled={ticketConsentBusy===t.id||!billableRate.amount} onClick={()=>void approveBillableSupport(t.id)} className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 disabled:opacity-40">{ticketConsentBusy===t.id?"Saving consent…":"Approve billable support"}</button>}
       {canSupport&&!t.billable&&t.billable_consent&&<span className="text-[10px] text-blue-300">Customer consent recorded</span>}
      </div>
      {expandedTicketId===t.id&&<div className="space-y-3 rounded-xl border border-white/10 bg-black/20 p-3">
       {ticketMessagesLoading?<p className="text-[11px] text-slate-500">Loading conversation…</p>:ticketMessages.length?<div className="max-h-72 space-y-3 overflow-y-auto">{ticketMessages.map(m=><div key={m.id} className={"max-w-[90%] rounded-xl p-3 "+(m.author_type==="portal"?"ml-auto bg-blue-600/15":"bg-white/[.05]")}><p className="text-[10px] font-semibold text-slate-300">{m.author_name|| (m.author_type==="portal"?"Your company":"ANERP support")} · {date(m.created_at)}</p><p className="mt-1 whitespace-pre-wrap text-[11px] leading-5 text-slate-200">{m.message}</p></div>)}</div>:<p className="text-[11px] text-slate-500">No conversation messages yet.</p>}
       {t.status!=="closed"&&<form onSubmit={event=>void sendTicketReply(event,t.id)} className="flex flex-col gap-2 sm:flex-row"><input value={ticketReply} onChange={event=>setTicketReply(event.target.value)} minLength={2} maxLength={8000} placeholder="Write a reply to ANERP support…" className="portal-input min-w-0 flex-1"/><button disabled={ticketReplyBusy||ticketReply.trim().length<2} className="min-h-10 rounded-full bg-blue-600 px-4 text-[10px] font-semibold text-white disabled:opacity-40">{ticketReplyBusy?"Sending…":"Send reply"}</button></form>}
       {t.status==="closed"&&<p className="text-[10px] text-slate-500">This ticket is closed. Create a new ticket for further assistance.</p>}
      </div>}
     </article>)}</div>:<p className="text-[12px] text-slate-500">No support tickets yet.</p>}
    </section>
   </>}
  </div>
 </main>;
}
