"use client";

import { useEffect,useState } from "react";
import { KeyRound,Plus,RefreshCw,ShieldCheck,UserRound } from "lucide-react";

type PortalUser={id:string;display_name:string;email:string;role_code:string;is_active:boolean;last_login_at:string|null;created_at:string};
const roles=[{value:"company_admin",label:"Company administrator"},{value:"billing",label:"Billing"},{value:"support",label:"Support"}];

export function PortalUserManagement(){
 const [users,setUsers]=useState<PortalUser[]>([]);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [temporaryPassword,setTemporaryPassword]=useState("");
 const [form,setForm]=useState({name:"",email:"",roleCode:"billing"});
 const [roleChanges,setRoleChanges]=useState<Record<string,string>>({});
 async function load(){
  setLoading(true);setError("");
  try{
   const response=await fetch("/api/portal/users",{cache:"no-store"});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Company portal users could not be loaded.");
   setUsers(data.users||[]);
  }catch(e){setError(e instanceof Error?e.message:"Company portal users could not be loaded.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function createUser(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();setBusy("create");setError("");setMessage("");setTemporaryPassword("");
  try{
   const response=await fetch("/api/portal/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(form)});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Portal account could not be created.");
   setTemporaryPassword(data.temporaryPassword);setMessage("Portal account created for "+data.user.email+".");
   setForm({name:"",email:"",roleCode:"billing"});await load();
  }catch(e){setError(e instanceof Error?e.message:"Portal account could not be created.");}
  finally{setBusy("");}
 }
 async function updateUser(user:PortalUser,isActive=user.is_active){
  setBusy(user.id);setError("");setMessage("");setTemporaryPassword("");
  try{
   const response=await fetch("/api/portal/users/"+user.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({roleCode:roleChanges[user.id]||user.role_code,isActive})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Portal account could not be updated.");
   setMessage("Portal account updated.");await load();
  }catch(e){setError(e instanceof Error?e.message:"Portal account could not be updated.");}
  finally{setBusy("");}
 }
 async function resetPassword(user:PortalUser){
  if(!window.confirm("Generate a new temporary password for "+user.email+"? Their existing password will stop working."))return;
  setBusy(user.id);setError("");setMessage("");setTemporaryPassword("");
  try{
   const response=await fetch("/api/portal/users/"+user.id+"/reset-password",{method:"POST"});
   const data=await response.json();if(!response.ok)throw new Error(data.error||"Password could not be reset.");
   setTemporaryPassword(data.temporaryPassword);setMessage("Temporary password generated for "+user.email+". "+data.message);
  }catch(e){setError(e instanceof Error?e.message:"Password could not be reset.");}
  finally{setBusy("");}
 }
 return <section className="portal-panel space-y-5">
  <div className="flex items-center justify-between gap-3"><div><h2 className="text-[16px] font-semibold">Company portal users</h2><p className="mt-1 text-[11px] text-slate-500">Create and manage company administrator, billing and support access.</p></div><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-blue-400"/><button type="button" onClick={()=>void load()} aria-label="Refresh company users" className="rounded-full border border-white/10 p-2 text-slate-400"><RefreshCw className="h-3.5 w-3.5"/></button></div></div>
  {error&&<p role="alert" className="rounded-xl bg-rose-500/10 p-3 text-xs text-rose-200">{error}</p>}
  {message&&<p role="status" className="rounded-xl bg-blue-500/10 p-3 text-xs text-blue-200">{message}</p>}
  {temporaryPassword&&<div className="rounded-xl border border-blue-400/20 bg-blue-500/10 p-4"><p className="text-xs font-semibold text-blue-200">Temporary password · shown once</p><code className="mt-2 block break-all text-sm text-white">{temporaryPassword}</code><button type="button" onClick={()=>void navigator.clipboard.writeText(temporaryPassword)} className="mt-2 text-[10px] font-semibold text-blue-300">Copy temporary password</button><p className="mt-2 text-[10px] text-slate-400">Deliver this securely. The user should change it after signing in.</p></div>}
  <form onSubmit={createUser} className="grid gap-3 sm:grid-cols-2">
   <label className="text-[10px] font-semibold text-slate-400">Full name<input required maxLength={160} value={form.name} onChange={e=>setForm(x=>({...x,name:e.target.value}))} className="portal-input mt-2"/></label>
   <label className="text-[10px] font-semibold text-slate-400">Work email<input type="email" required value={form.email} onChange={e=>setForm(x=>({...x,email:e.target.value}))} className="portal-input mt-2"/></label>
   <label className="text-[10px] font-semibold text-slate-400">Portal role<select value={form.roleCode} onChange={e=>setForm(x=>({...x,roleCode:e.target.value}))} className="portal-input mt-2">{roles.map(role=><option key={role.value} value={role.value}>{role.label}</option>)}</select></label>
   <div className="flex items-end"><button disabled={busy==="create"} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-blue-600 px-5 text-[11px] font-semibold text-white disabled:opacity-50"><Plus className="h-4 w-4"/>{busy==="create"?"Creating…":"Create portal user"}</button></div>
  </form>
  <div className="space-y-2">{loading?<p className="text-xs text-slate-500">Loading company users…</p>:users.map(user=><article key={user.id} className="portal-row flex-col items-stretch">
   <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-600/10 text-blue-300"><UserRound className="h-4 w-4"/></div><div className="min-w-0"><strong className="block text-[12px]">{user.display_name}</strong><p className="mt-1 text-[10px] text-slate-500">{user.email}</p></div></div><span className={"portal-status "+(user.is_active?"ok":"warn")}>{user.is_active?"Active":"Disabled"}</span></div>
   <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
    <select value={roleChanges[user.id]||user.role_code} onChange={e=>setRoleChanges(x=>({...x,[user.id]:e.target.value}))} className="portal-input text-[11px]">{roles.map(role=><option key={role.value} value={role.value}>{role.label}</option>)}</select>
    <button type="button" disabled={busy===user.id||((roleChanges[user.id]||user.role_code)===user.role_code&&user.is_active)} onClick={()=>void updateUser(user,true)} className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 disabled:opacity-40">Save / enable</button>
    <button type="button" disabled={busy===user.id||!user.is_active} onClick={()=>void updateUser(user,false)} className="rounded-full border border-white/10 px-3 py-2 text-[10px] font-semibold text-slate-300 disabled:opacity-40">Disable</button>
   </div>
   <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-[10px] text-slate-500">{user.last_login_at?"Last sign-in: "+new Date(user.last_login_at).toLocaleString("en-PG"):"Has not signed in yet"}</p><button type="button" disabled={busy===user.id} onClick={()=>void resetPassword(user)} className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-blue-300 disabled:opacity-40"><KeyRound className="h-3.5 w-3.5"/>Reset password</button></div>
  </article>)}</div>
 </section>;
}
