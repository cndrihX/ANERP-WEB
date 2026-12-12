import { redirect } from "next/navigation";
import { getPortalUser } from "@/lib/platform-auth";
import { PaypalReturnHandler } from "@/components/PaypalReturnHandler";

export const dynamic="force-dynamic";
export const metadata={title:"Confirm PayPal payment"};

export default async function PaypalReturnPage({searchParams}:{searchParams:Promise<{token?:string;payment_id?:string}>}) {
 const params=await searchParams;
 const user=await getPortalUser();
 if(!user) {
  const returnTo="/portal/paypal-return?"+new URLSearchParams({token:params.token||"",payment_id:params.payment_id||""}).toString();
  redirect("/portal/signin?returnTo="+encodeURIComponent(returnTo));
 }
 return <PaypalReturnHandler orderId={params.token||""}/>;
}
