"use client";

import { useEffect,useState } from "react";
import Link from "next/link";

export function PaypalReturnHandler({orderId}:{orderId:string}) {
 const [status,setStatus]=useState<"loading"|"paid"|"error">("loading");
 const [message,setMessage]=useState("Confirming your PayPal payment with the provider…");
 useEffect(()=>{
  let live=true;
  if(!orderId) {
   setStatus("error");
   setMessage("PayPal did not return an order reference. No licence has been activated. Contact ANERP support with your payment reference.");
   return;
  }
  void fetch("/api/portal/checkout/paypal/capture",{
   method:"POST",
   headers:{"Content-Type":"application/json"},
   body:JSON.stringify({orderId}),
  }).then(async response=>{
   const data=await response.json();
   if(!response.ok) throw new Error(data.error||"PayPal payment could not be confirmed.");
   if(live) {
    setStatus("paid");
    setMessage(data.status==="paid"?"PayPal confirmed your payment. Your company subscription is active or has been renewed.":"Your payment has been received.");
   }
  }).catch(error=>{
   if(live) {
    setStatus("error");
    setMessage(error instanceof Error?error.message:"PayPal payment could not be confirmed.");
   }
  });
  return ()=>{live=false;};
 },[orderId]);
 return <main className="min-h-screen bg-slate-100 px-5 py-16 text-slate-900">
  <section className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
   <p className="text-xs font-semibold uppercase tracking-[.18em] text-blue-600">ANERP customer portal</p>
   <h1 className="mt-3 text-2xl font-semibold">{status==="loading"?"Confirming PayPal payment":status==="paid"?"Payment confirmed":"Payment not confirmed"}</h1>
   <p role="status" className="mt-3 text-sm leading-6 text-slate-600">{message}</p>
   <p className="mt-4 text-[11px] text-slate-500">Payment reference: {orderId||"Not provided"}</p>
   <Link href="/portal" className="mt-7 inline-flex min-h-11 items-center rounded-full bg-blue-600 px-5 text-xs font-semibold text-white">Return to customer portal</Link>
  </section>
 </main>;
}
