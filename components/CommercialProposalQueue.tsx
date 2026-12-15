"use client";
import {useEffect,useState} from "react";
type Proposal={id:string;proposal_number:string;company_name:string;requester_email:string|null;blueprint_code:string;industry:string;company_size:string;max_users:number;branch_count:number;warehouse_count:number;term_months:number;status:string;subtotal:string|null;gst_amount:string|null;total_amount:string|null;payment_status:string;payment_provider:string|null;payment_reference:string|null;bank_name:string|null;remittance_date:string|null;receipt_filename:string|null;artifacts_issued_at:string|null};
type Price={item_code:string;description:string;unit_price:string;is_active:boolean};
const money=(value:string|null)=>value===null?"—":new Intl.NumberFormat("en-PG",{style:"currency",currency:"PGK"}).format(Number(value));
export function CommercialProposalQueue(){
 const [proposals,setProposals]=useState<Proposal[]>([]),[prices,setPrices]=useState<Price[]>([]);
 const [busy,setBusy]=useState(""),[error,setError]=useState(""),[notice,setNotice]=useState(""),[notes,setNotes]=useState<Record<string,string>>({});
 const [price,setPrice]=useState({itemCode:"base_license",description:"Base company licence",unitPrice:"",isActive:true});
 async function refresh(){
  setError("");
  try{const [p,c]=await Promise.all([fetch("/api/platform/commercial-proposals",{cache:"no-store"}),fetch("/api/platform/commercial-pricing",{cache:"no-store"})]);const [pd,cd]=await Promise.all([p.json(),c.json()]);if(!p.ok)throw new Error(pd.error||"Proposal queue unavailable.");if(!c.ok)throw new Error(cd.error||"Pricing catalogue unavailable.");setProposals(pd.proposals||[]);setPrices(cd.prices||[]);}
  catch(e){setError(e instanceof Error?e.message:"Commercial queue unavailable.");}
 }
 useEffect(()=>{void refresh();},[]);
 async function review(id:string,action:"approve"|"decline"){
  setBusy(id);setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-proposals/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,reviewNotes:notes[id]||""})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Review failed.");setNotice(action==="approve"?"PGK quote approved, including 10% GST.":"Proposal declined.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"Review failed.");}finally{setBusy("");}
 }
 async function verify(id:string,action:"verify"|"reject"){
  if(action==="reject"&&!notes[id]?.trim()){setError("Enter a reason before rejecting remittance proof.");return;}
  setBusy(id);setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-proposals/"+id+"/payment",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,note:notes[id]||""})});const d=await r.json();if(!r.ok)throw new Error(d.error||"EFT verification failed.");setNotice(action==="verify"?"EFT verified; signed licence and manifest issued.":"EFT proof rejected.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"EFT verification failed.");}finally{setBusy("");}
 }
 async function savePrice(e:React.FormEvent){
  e.preventDefault();setBusy("price");setError("");setNotice("");
  try{const r=await fetch("/api/platform/commercial-pricing",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(price)});const d=await r.json();if(!r.ok)throw new Error(d.error||"Price update failed.");setNotice("PGK pricing rate saved.");await refresh();}
  catch(e){setError(e instanceof Error?e.message:"Price update failed.");}finally{setBusy("");}
 }
 return <div className="space-y-6">
  <header className="platform-card min-w-0 space-y-2"><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-blue-400">Commercial operations</p><h1 className="text-2xl font-semibold">Blueprint proposal queue</h1><p className="max-w-3xl break-words whitespace-normal text-xs leading-6 text-slate-400">Review client-edited PNG blueprints, issue PGK quotes including 10% GST, verify PNG bank remittances, and deliver signed OVA licence and blueprint files. Stripe payments are confirmed only through verified signed webhooks when Stripe is enabled.</p></header>
  {error&&<p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}{notice&&<p role="status" className="rounded-xl bg-blue-500/10 p-3 text-xs text-blue-200">{notice}</p>}
  <section className="platform-card space-y-3"><div><h2 className="text-sm font-semibold">PGK pricing catalogue</h2><p className="mt-1 text-[10px] text-slate-500">Use base_license, user_seat, branch, warehouse or module:&lt;code&gt; price codes. Rates are snapshotted when a proposal is approved.</p></div>
   <div className="grid gap-2 sm:grid-cols-2">{prices.map(p=><div key={p.item_code} className="flex justify-between rounded-xl border border-white/10 p-3 text-[11px]"><span><b>{p.item_code}</b><small className="block text-slate-500">{p.description}</small></span><b>{money(p.unit_price)}</b></div>)}</div>
   <form onSubmit={savePrice} className="grid gap-2 sm:grid-cols-[1fr_1.2fr_.7fr_auto]"><input value={price.itemCode} onChange={e=>setPrice(v=>({...v,itemCode:e.target.value}))} placeholder="item code" required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs"/><input value={price.description} onChange={e=>setPrice(v=>({...v,description:e.target.value}))} placeholder="description" required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs"/><input type="number" min="0" step=".01" value={price.unitPrice} onChange={e=>setPrice(v=>({...v,unitPrice:e.target.value}))} placeholder="PGK price" required className="rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs"/><button disabled={!!busy} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold">Save price</button></form>
  </section>
  <section className="space-y-3"><h2 className="text-sm font-semibold">Proposals awaiting decision</h2>{proposals.map(p=><article key={p.id} className="platform-card space-y-3">
   <div className="flex flex-wrap justify-between gap-3"><div><b className="text-xs">{p.proposal_number} · {p.company_name}</b><p className="mt-1 text-[10px] text-slate-500">{p.blueprint_code} · {p.industry} · {p.company_size} · {p.max_users} users · {p.branch_count} branches · {p.warehouse_count} warehouses · {p.term_months} months</p><p className="text-[10px] text-slate-500">{p.requester_email||""}</p></div><span className="rounded-full bg-white/10 px-3 py-1 text-[10px]">{p.status} / {p.payment_status}</span></div>
   {p.status==="submitted"&&<><textarea value={notes[p.id]||""} onChange={e=>setNotes(v=>({...v,[p.id]:e.target.value}))} rows={2} placeholder="Review notes; required for decline" className="w-full rounded-lg border border-white/10 bg-[#090a0c] p-3 text-xs"/><div className="flex gap-2"><button disabled={!!busy} onClick={()=>void review(p.id,"approve")} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold">Approve & quote</button><button disabled={!!busy} onClick={()=>void review(p.id,"decline")} className="rounded-full border border-white/10 px-4 py-2 text-[10px]">Decline</button></div></>}
   {p.status!=="submitted"&&<div className="grid grid-cols-3 gap-2 text-xs"><span><small className="block text-slate-500">Subtotal</small>{money(p.subtotal)}</span><span><small className="block text-slate-500">GST 10%</small>{money(p.gst_amount)}</span><span><small className="block text-slate-500">Total PGK</small><b>{money(p.total_amount)}</b></span></div>}
   {p.payment_provider==="eft"&&p.payment_status==="pending_review"&&<div className="space-y-2 rounded-xl bg-white/[.04] p-3"><p className="text-[10px] text-slate-300">EFT: {p.bank_name||"Bank"} · Ref {p.payment_reference||"—"} · {p.remittance_date||"—"} · {p.receipt_filename||"No file"}</p><a href={"/api/platform/commercial-proposals/"+p.id+"/payment"} target="_blank" rel="noreferrer" className="text-[10px] text-blue-400 underline">Open encrypted remittance proof</a><textarea value={notes[p.id]||""} onChange={e=>setNotes(v=>({...v,[p.id]:e.target.value}))} rows={2} placeholder="Reason if rejecting proof" className="w-full rounded-lg border border-white/10 bg-[#090a0c] p-3 text-xs"/><div className="flex gap-2"><button disabled={!!busy} onClick={()=>void verify(p.id,"verify")} className="rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold">Verify and issue files</button><button disabled={!!busy} onClick={()=>void verify(p.id,"reject")} className="rounded-full border border-white/10 px-4 py-2 text-[10px]">Reject proof</button></div></div>}
   {p.status==="paid"&&<p className="text-[10px] text-emerald-300">Signed artefacts issued {p.artifacts_issued_at?new Date(p.artifacts_issued_at).toLocaleString("en-PG"):""}.</p>}
  </article>)}{!proposals.length&&<p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">No commercial proposals submitted.</p>}</section>
 </div>;
}
