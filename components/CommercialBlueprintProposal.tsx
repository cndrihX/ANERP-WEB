"use client";
import {useEffect,useMemo,useState} from "react";
import {CheckCircle2,Download,FileJson,LoaderCircle,Send,Wallet} from "lucide-react";

type Blueprint={blueprint_code:string;name:string;industry:string;company_size:string;version?:number;schema_version:string;country:string;organization:{nodes:any[];edges:any[]};[key:string]:any};
type Proposal={id:string;proposal_number:string;status:string;blueprint_code:string;industry:string;company_size:string;subtotal:string|null;gst_amount:string|null;total_amount:string|null;currency:string;payment_status:string;payment_provider:string|null;payment_reference:string|null;review_notes:string|null;artifacts_issued_at:string|null};
const money=(value:string|null)=>value===null?"Pending quote":new Intl.NumberFormat("en-PG",{style:"currency",currency:"PGK"}).format(Number(value));
export function CommercialBlueprintProposal(){
 const [blueprints,setBlueprints]=useState<Blueprint[]>([]);
 const [selected,setSelected]=useState("");
 const [editor,setEditor]=useState("");
 const [maxUsers,setMaxUsers]=useState(25);const [branchCount,setBranchCount]=useState(1);const [warehouseCount,setWarehouseCount]=useState(1);const [termMonths,setTermMonths]=useState(12);const [modules,setModules]=useState("hr_payroll,finance,inventory,sales");
 const [proposals,setProposals]=useState<Proposal[]>([]);
 const [loading,setLoading]=useState(true);const [busy,setBusy]=useState("");const [error,setError]=useState("");const [message,setMessage]=useState("");
 const [paying,setPaying]=useState<Proposal|null>(null);const [paymentMethod,setPaymentMethod]=useState<"eft"|"stripe">("eft");
 const [proof,setProof]=useState<File|null>(null);const [bankName,setBankName]=useState("");const [reference,setReference]=useState("");const [remittanceDate,setRemittanceDate]=useState(new Date().toISOString().slice(0,10));
 const [bankInstructions,setBankInstructions]=useState<{bankName:string;accountName:string;accountNumber:string;branch:string;referencePrefix:string;testMode:boolean}|null>(null);const [stripeEnabled,setStripeEnabled]=useState(false);
 const parsed=useMemo(()=>{try{return {value:JSON.parse(editor) as Blueprint,error:""};}catch(e){return {value:null,error:e instanceof Error?e.message:"Invalid blueprint JSON"};}},[editor]);
 async function refresh(){
  setError("");
  try{
   const [b,p]=await Promise.all([fetch("/api/portal/blueprints",{cache:"no-store"}),fetch("/api/portal/commercial-proposals",{cache:"no-store"})]);
   const [bd,pd]=await Promise.all([b.json(),p.json()]);
   if(!b.ok)throw new Error(bd.error||"PNG blueprint catalogue unavailable.");
   if(!p.ok)throw new Error(pd.error||"Your proposal history could not be loaded.");
   setBlueprints(bd.blueprints||[]);setProposals(pd.proposals||[]);
   if(!selected&&bd.blueprints?.length){setSelected(bd.blueprints[0].blueprint_code);setEditor(JSON.stringify(bd.blueprints[0],null,2));}
  }catch(e){setError(e instanceof Error?e.message:"Commercial proposal data unavailable.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void refresh();},[]);
 function choose(code:string){const item=blueprints.find(x=>x.blueprint_code===code);if(item){setSelected(code);setEditor(JSON.stringify(item,null,2));}}
 async function submit(event:React.FormEvent){
  event.preventDefault();setBusy("submit");setError("");setMessage("");
  if(!parsed.value){setError("Fix the blueprint JSON before submitting.");setBusy("");return;}
  const blueprint=parsed.value;
  const selectedModules=[...new Set(modules.split(",").map(x=>x.trim()).filter(Boolean))];
  try{
   const response=await fetch("/api/portal/commercial-proposals",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({blueprint,graph:blueprint.organization,maxUsers,branchCount,warehouseCount,termMonths,modules:selectedModules})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Proposal submission failed.");
   setMessage("Proposal "+data.proposal.proposal_number+" submitted for Super Admin review.");
   await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Proposal submission failed.");}
  finally{setBusy("");}
 }
 async function openPayment(proposal:Proposal){
  setPaying(proposal);setProof(null);setReference("");setBankName("");setPaymentMethod("eft");setBankInstructions(null);setStripeEnabled(false);
  try{const r=await fetch("/api/portal/commercial-proposals/"+proposal.id+"/payment",{cache:"no-store"});const d=await r.json();if(r.ok){setBankInstructions(d.bankInstructions||null);setStripeEnabled(Boolean(d.paymentMethods?.stripe));}}
  catch{/* Checkout remains available; bank instruction panel can be retried by refresh. */}
 }
 async function pay(event:React.FormEvent){
  event.preventDefault();if(!paying)return;setBusy("pay");setError("");setMessage("");
  try{
   let response:Response;
   if(paymentMethod==="stripe"){
    response=await fetch("/api/portal/commercial-proposals/"+paying.id+"/payment",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({provider:"stripe"})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Stripe checkout failed.");
    window.location.assign(data.checkoutUrl);return;
   }
   if(!proof)throw new Error("Choose your bank transfer proof.");
   const form=new FormData();form.set("receipt",proof);form.set("paymentReference",reference);form.set("bankName",bankName);form.set("remittanceDate",remittanceDate);
   response=await fetch("/api/portal/commercial-proposals/"+paying.id+"/payment",{method:"POST",body:form});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"EFT proof upload failed.");
   setMessage(data.message||"Proof submitted for verification.");setPaying(null);await refresh();
  }catch(e){setError(e instanceof Error?e.message:"Payment submission failed.");}
  finally{setBusy("");}
 }
 async function download(proposal:Proposal,file:"license"|"blueprint"){
  try{const r=await fetch("/api/portal/commercial-proposals/"+proposal.id+"/artifacts?file="+file);if(!r.ok){const d=await r.json();throw new Error(d.error||"Signed artifact unavailable.");}
   const blob=await r.blob();const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=file==="license"?"anerp-license.json":"anerp-blueprint-manifest.json";a.click();URL.revokeObjectURL(url);
  }catch(e){setError(e instanceof Error?e.message:"Artifact download failed.");}
 }
 return <main className="min-h-screen bg-[#070809] px-5 py-8 text-white sm:px-8">
  <div className="mx-auto max-w-[1120px] space-y-7">
   <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-blue-400">PNG commercial licensing</p><h1 className="mt-2 text-2xl font-semibold">Industry blueprint proposal</h1><p className="mt-2 max-w-3xl text-sm leading-6 text-slate-400">Choose a PNG industry blueprint, customize the organization graph and licence scope, then submit it for a PGK quote including 10% GST. The OVA installer receives signed files after verified payment.</p></div>
   {error&&<p role="alert" className="rounded-xl border border-rose-400/20 bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}
   {message&&<p role="status" className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-3 text-xs text-blue-200">{message}</p>}
   <section className="rounded-2xl border border-white/10 bg-[#101114] p-5 sm:p-6">
    <form onSubmit={submit} className="space-y-5">
     <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-sm font-semibold">Select and customize a blueprint</h2><p className="mt-1 text-[11px] text-slate-400">The editor accepts the published PNG blueprint schema. The saved submission is a frozen snapshot.</p></div><label className="text-[11px] text-slate-400">Blueprint<select value={selected} onChange={e=>choose(e.target.value)} className="mt-1 block min-w-64 rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs text-white">{blueprints.map(b=><option key={b.blueprint_code} value={b.blueprint_code}>{b.name} · {b.company_size}</option>)}</select></label></div>
     <textarea value={editor} onChange={e=>setEditor(e.target.value)} rows={18} spellCheck={false} aria-label="Editable PNG blueprint JSON" className="w-full rounded-xl border border-white/10 bg-[#090a0c] p-3 font-mono text-[11px] leading-5 text-slate-200 outline-none focus:border-blue-500"/>
     {parsed.error&&<p className="text-[11px] text-amber-300">JSON: {parsed.error}</p>}
     <div className="grid gap-3 sm:grid-cols-4">
      <label className="text-[10px] text-slate-400">Licensed users<input type="number" min={1} max={100000} value={maxUsers} onChange={e=>setMaxUsers(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-sm text-white"/></label>
      <label className="text-[10px] text-slate-400">Branches<input type="number" min={1} max={10000} value={branchCount} onChange={e=>setBranchCount(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-sm text-white"/></label>
      <label className="text-[10px] text-slate-400">Warehouses<input type="number" min={0} max={10000} value={warehouseCount} onChange={e=>setWarehouseCount(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-sm text-white"/></label>
      <label className="text-[10px] text-slate-400">Term (months)<input type="number" min={1} max={60} value={termMonths} onChange={e=>setTermMonths(Number(e.target.value))} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-sm text-white"/></label>
     </div>
     <label className="block text-[10px] text-slate-400">Enabled modules (comma-separated codes)<input value={modules} onChange={e=>setModules(e.target.value)} className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs text-white" placeholder="hr_payroll,finance,inventory,sales"/></label>
     <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-xl text-[10px] leading-5 text-slate-500">Submitting creates a review request only. No charge is taken until a Super Admin approves the proposal and issues a quote.</p><button disabled={busy==="submit"||!parsed.value||loading} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy==="submit"?<LoaderCircle className="h-4 w-4 animate-spin"/>:<Send className="h-4 w-4"/>}Submit proposal</button></div>
    </form>
   </section>
   <section className="space-y-3"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Your proposal history</h2><button onClick={()=>void refresh()} className="text-[11px] text-blue-400">Refresh</button></div>
    {loading?<p className="text-xs text-slate-500">Loading proposals…</p>:proposals.map(p=><article key={p.id} className="rounded-2xl border border-white/10 bg-[#101114] p-4 sm:p-5">
     <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold text-white">{p.proposal_number}</p><p className="mt-1 text-[11px] text-slate-400">{p.blueprint_code} · {p.industry} · {p.company_size}</p></div><span className="rounded-full bg-white/10 px-3 py-1 text-[10px] text-slate-200">{p.status.replaceAll("_"," ")}</span></div>
     <div className="mt-4 grid gap-3 sm:grid-cols-4"><div><small className="text-[10px] text-slate-500">Subtotal</small><p className="mt-1 text-xs">{money(p.subtotal)}</p></div><div><small className="text-[10px] text-slate-500">GST · 10%</small><p className="mt-1 text-xs">{money(p.gst_amount)}</p></div><div><small className="text-[10px] text-slate-500">Total · PGK</small><p className="mt-1 text-xs font-semibold">{money(p.total_amount)}</p></div><div><small className="text-[10px] text-slate-500">Payment</small><p className="mt-1 text-xs">{p.payment_status.replaceAll("_"," ")}</p></div></div>
     {p.review_notes&&<p className="mt-3 text-[11px] text-slate-400">Review note: {p.review_notes}</p>}
     <div className="mt-4 flex flex-wrap gap-2">
      {p.status==="approved"&&["unpaid","rejected"].includes(p.payment_status)&&<button onClick={()=>void openPayment(p)} className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-[10px] font-semibold"><Wallet className="h-3.5 w-3.5"/>Pay approved quote</button>}
      {p.status==="paid"&&<><button onClick={()=>void download(p,"license")} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[10px] font-semibold"><Download className="h-3.5 w-3.5"/>anerp-license.json</button><button onClick={()=>void download(p,"blueprint")} className="inline-flex items-center gap-2 rounded-full border border-white/10 px-4 py-2 text-[10px] font-semibold"><FileJson className="h-3.5 w-3.5"/>blueprint manifest</button></>}
     </div>
    </article>)}
    {!loading&&!proposals.length&&<p className="rounded-xl border border-dashed border-white/10 p-6 text-center text-xs text-slate-500">No blueprint proposals submitted yet.</p>}
   </section>
   {paying&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4"><div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111317] p-5 sm:p-6">
    <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Pay {paying.proposal_number}</h2><button onClick={()=>setPaying(null)} className="text-xs text-slate-400">Close</button></div>
    <p className="mt-2 text-xs text-slate-400">Total payable: <b className="text-white">{money(paying.total_amount)}</b> (includes 10% PNG GST).</p>
    <div className="mt-4 flex gap-2"><button type="button" onClick={()=>setPaymentMethod("eft")} className={"rounded-full px-4 py-2 text-[10px] font-semibold "+(paymentMethod==="eft"?"bg-blue-600":"bg-white/10")}>PNG Bank EFT</button>{stripeEnabled&&<button type="button" onClick={()=>setPaymentMethod("stripe")} className={"rounded-full px-4 py-2 text-[10px] font-semibold "+(paymentMethod==="stripe"?"bg-blue-600":"bg-white/10")}>Stripe</button>}</div>{!stripeEnabled&&<p className="mt-3 text-[10px] text-slate-500">Stripe checkout is currently disabled by ANERP and will be available after its payment credentials and webhook are configured.</p>}
    {paymentMethod==="eft"&&<div className="mt-4 rounded-xl bg-white/[.04] p-4 text-[11px] leading-6 text-slate-300">{bankInstructions?.testMode&&<div role="alert" className="mb-3 rounded-lg border border-amber-400/30 bg-amber-400/10 p-3 font-semibold text-amber-200">TEST ONLY — these are fictional ANERP staging bank details. Do not transfer real funds. Replace them with verified company bank details before accepting customer remittances.</div>}<b className="text-white">Bank remittance instructions</b><p>{bankInstructions?.bankName||"Bank details will be supplied by ANERP."}</p><p>Account name: {bankInstructions?.accountName||"Contact ANERP billing"}</p><p>Account number: {bankInstructions?.accountNumber||"Contact ANERP billing"}</p><p>Branch: {bankInstructions?.branch||"As advised by ANERP"}</p><p className="mt-2 text-slate-500">Use your proposal reference {paying.proposal_number} as the bank transfer narration.</p></div>}
    <form onSubmit={pay} className="mt-4 space-y-3">
     {paymentMethod==="eft"?<><label className="block text-[10px] text-slate-400">Bank name<input value={bankName} onChange={e=>setBankName(e.target.value)} maxLength={120} required className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs text-white"/></label><label className="block text-[10px] text-slate-400">EFT reference<input value={reference} onChange={e=>setReference(e.target.value)} maxLength={120} required className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs text-white"/></label><label className="block text-[10px] text-slate-400">Remittance date<input type="date" value={remittanceDate} onChange={e=>setRemittanceDate(e.target.value)} required className="mt-1 block w-full rounded-lg border border-white/10 bg-[#090a0c] px-3 py-2 text-xs text-white"/></label><label className="block text-[10px] text-slate-400">Payment proof · PDF, PNG or JPG (max 5 MB)<input type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e=>setProof(e.target.files?.[0]||null)} required className="mt-1 block w-full text-xs text-slate-300"/></label></>:<p className="text-[11px] text-slate-400">Continue to the secure Stripe-hosted checkout. ANERP issues your deliverables only after the signed Stripe webhook confirms payment.</p>}
     <button disabled={busy==="pay"} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-xs font-semibold disabled:opacity-50">{busy==="pay"?"Processing…":paymentMethod==="eft"?(bankInstructions?.testMode?"Submit test proof (staging only)":"Submit proof for verification"):"Continue to Stripe checkout"}{busy!=="pay"&&<CheckCircle2 className="h-4 w-4"/>}</button>
    </form>
   </div></div>}
  </div>
 </main>;
}
