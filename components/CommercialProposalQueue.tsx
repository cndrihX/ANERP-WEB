"use client";
import {useEffect,useState} from "react";
import {CheckCircle2,ExternalLink,RefreshCw,Save,ShieldCheck,XCircle} from "lucide-react";
type Proposal={id:string;proposal_number:string;company_name:string;legal_name:string;requester_name:string|null;requester_email:string|null;blueprint_code:string;industry:string;company_size:string;blueprint_snapshot:any;graph_snapshot:any;enabled_modules:string[];max_users:number;branch_count:number;warehouse_count:number;term_months:number;status:string;subtotal:string|null;gst_amount:string|null;total_amount:string|null;payment_status:string;payment_provider:string|null;payment_reference:string|null;bank_name:string|null;remittance_date:string|null;receipt_filename:string|null;review_notes:string|null;currency:string};
type Price={item_code:string;description:string;unit_price:string;is_active:boolean};
const format=(v:string|null)=>v===null?"—":new Intl.NumberFormat("en-PG",{style:"currency",currency:"PGK"}).format(Number(v));
export function CommercialProposalQueue(){
 const [proposals,setProposals]=useState<Proposal[]>([]);const [prices,setPrices]=useState<Price[]>([]);
 const [busy,setBusy]=useState("");const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const [notes,setNotes]=useState<Record<string,string>>({});
 const [newPrice,setNewPrice]=useState({itemCode:"base_license",description:"Base company licence",unitPrice:"",isActive:true});
 async function refresh(){
  setError("");
  try{const [p,c]=await Promise.all([fetch("/api/platform/commercial-proposals",{cache:"no-store"}),fetch("/api/platform/commercial-pricing",{cache:"no-store"})]);const [pd,cd]=await Promise.all([p.json(),c.json()]);if(!p.ok)throw new Error(pd.error||"Proposal queue unavailable.");if(!c.ok)throw new Error(cd.error||"Pricing catalogue unavailable.");setProposals(pd.proposals||[]);setPrices(cd.prices||[]);}
  catch(e){setError(e instanceof Error?e.message:"Commercial queue unavailable.");}
 }
 useEffect(()=>{void refresh();},[]);
 async function review(p:Proposal,action:"approve"|"decline"){
  setBusy(p.id);setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-proposals/"+p.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,reviewNotes:notes[p.id]||""})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Proposal review failed.");setNotice(action==="approve"?"Quote approved: "+format(d.proposal.total_amount)+" including 10% GST.":"Proposal declined.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"Proposal review failed.");}finally{setBusy("");}
 }
 async function verify(p:Proposal,action:"verify"|"reject"){
  const note=notes[p.id]||"";
  if(action==="reject"&&!note.trim()){setError("Add a rejection reason before rejecting EFT proof.");return;}
  setBusy(p.id);setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-proposals/"+p.id+"/payment",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,note})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Payment verification failed.");setNotice(action==="verify"?"EFT verified. Signed licence and blueprint artifacts issued.":"EFT proof rejected.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"Payment verification failed.");}finally{setBusy("");}
 }
 async function savePrice(event:React.FormEvent){
  event.preventDefault();setBusy("price");setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-pricing",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(newPrice)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Price could not be saved.");setNotice("PGK price saved.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"Price could not be saved.");}finally{setBusy("");}
 }
 return <div className="space-y-7">
  <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="marketing-eyebrow">Commercial operations</p><h1 className="mt-3 text-2xl font-semibold text-white">Blueprint proposals.</h1><p className="mt-2 max-w-2xl text-xs leading-6 text-slate-400">Review client-edited PNG blueprints, approve immutable PGK quotes, verify PNG Bank EFT remittances and issue signed OVA artifacts. Stripe payments are fulfilled only by signed webhooks.</p></div><button onClick={()=>void refresh()} className="rounded-full border border-white/10 p-2 text-slate-300"><RefreshCw className="h-4 w-4"/></button></div>
  {error&&<p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}
  {notice&&<p role="status" className="rounded-xl bg-blue-500/10 p-3 text-xs text-blue-200">{notice}</p>}
  <section className="platform-card space-y-4"><div><h2 className="text-sm font-semibold text-white">PGK pricing catalogue</h2><p className="mt-1 text-[10px] text-slate-500">Quote lines: base_license, user_seat, branch, warehouse and module:&lt;code&gt;. Every approved commercial quote applies 10% GST.</p></div>
   <div className="grid gap-2 sm:grid-cols-2">{prices.map(p=><div key={p.item_code} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 p-3"><div><b className="text-[11px]">{p.item_code}</b><p className="text-[10px] text-slate-500">{p.description}</p></div><span className="text-xs font-semibold">{format(p.unit_price)}</span></div>)}</div>
   <form onSubmit={savePrice} className="grid gap-2 md:grid-cols-[1.1fr_1.4fr_.8fr_auto]">
    <input value={newPrice.itemCode} onChange={e=>setNewPrice(v=>({...v,itemCode:e.target.value}))} placeholder="base_license / module:..." required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-[11px] text-white"/>
    <input value={newPrice.description} onChange={e=>setNewPrice(v=>({...v,description:e.target.value}))} placeholder="Price description" required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-[11px] text-white"/>
    <input type="number" min="0" step=".01" value={newPrice.unitPrice} onChange={e=>setNewPrice(v=>({...v,unitPrice:e.target.value}))} placeholder="PGK price" required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-[11px] text-white"/>
    <button disabled={busy==="price"} className="inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold"><Save className="h-3.5 w-3.5"/>Save rate</button>
   </form>
  </section>
  <section className="space-y-3"><h2 className="text-sm font-semibold text-white">Proposal review queue <span className="ml-2 text-[10px] font-normal text-slate-500">{proposals.filter(p=>p.status==="submitted").length} awaiting review</span></h2>
   {proposals.map(p=><article key={p.id} className="platform-card space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-3"><div><b className="text-xs text-white">{p.proposal_number} · {p.company_name}</b><p className="mt-1 text-[10px] text-slate-500">{p.blueprint_code} / {p.industry} / {p.company_size} · {p.max_users} users · {p.branch_count} branches · {p.warehouse_count} warehouses · {p.term_months} months</p><p className="mt-1 text-[10px] text-slate-500">Submitted by {p.requester_name||"Portal user"} ({p.requester_email||"no email"})</p></div><span className="platform-badge">{p.status} · {p.payment_status}</span></div>
    <details className="rounded-xl bg-white/[.03] p-3"><summary className="cursor-pointer text-[10px] font-semibold text-blue-300">Inspect submitted blueprint and graph snapshot</summary><pre className="mt-3 max-h-72 overflow-auto whitespace-pre-wrap break-words text-[9px] text-slate-400">{JSON.stringify({blueprint:p.blueprint_snapshot,organization:p.graph_snapshot,modules:p.enabled_modules},null,2)}</pre></details>
    {p.status==="submitted"&&<div className="space-y-2"><textarea value={notes[p.id]||""} onChange={e=>setNotes(v=>({...v,[p.id]:e.target.value}))} rows={2} placeholder="Review notes (required when declining)" className="w-full rounded-lg border border-white/10 bg-[#090a0c] p-3 text-[11px] text-white"/><div className="flex gap-2"><button disabled={!!busy} onClick={()=>void review(p,"approve")} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold"><CheckCircle2 className="h-3.5 w-3.5"/>Approve & create PGK quote</button><button disabled={!!busy} onClick={()=>void review(p,"decline")} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[10px]"><XCircle className="h-3.5 w-3.5"/>Decline</button></div></div>}
    {p.status!=="submitted"&&<div className="grid gap-2 sm:grid-cols-4"><div><small className="text-[10px] text-slate-500">Subtotal</small><p className="text-xs">{format(p.subtotal)}</p></div><div><small className="text-[10px] text-slate-500">GST 10%</small><p className="text-xs">{format(p.gst_amount)}</p></div><div><small className="text-[10px] text-slate-500">Total PGK</small><p className="text-xs font-semibold">{format(p.total_amount)}</p></div><div><small className="text-[10px] text-slate-500">Payment route</small><p className="text-xs">{p.payment_provider||"—"}</p></div></div>}
    {p.payment_provider==="eft"&&p.payment_status==="pending_review"&&<div className="space-y-2 rounded-xl bg-white/[.03] p-3"><p className="text-[10px] text-slate-300">EFT {p.bank_name||""} · Ref {p.payment_reference||"—"} · {p.remittance_date||"—"} · {p.receipt_filename||"No receipt"}</p><a href={"/api/platform/commercial-proposals/"+p.id+"/payment"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-400">View remittance proof <ExternalLink className="h-3 w-3"/></a><textarea value={notes[p.id]||""} onChange={e=>setNotes(v=>({...v,[p.id]:e.target.value}))} rows={2} placeholder="Required if rejecting proof" className="w-full rounded-lg border border-white/10 bg-[#090a0c] p-3 text-[11px] text-white"/><div className="flex gap-2"><button disabled={!!busy} onClick={()=>void verify(p,"verify")} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold">Verify EFT & issue licence</button><button disabled={!!busy} onClick={()=>void verify(p,"reject")} className="rounded-full border border-white/10 px-4 py-2 text-[10px]">Reject proof</button></div></div>}
    {p.status==="paid"&&<p className="text-[10px] text-emerald-300">Signed licence and blueprint manifest issued {p.artifacts_issued_at?new Date(p.artifacts_issued_at).toLocaleString("en-PG"):""}.</p>}
   </article>)}
   {!proposals.length&&<p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">No commercial proposals submitted.</p>}
  </section>
 </div>;
}
