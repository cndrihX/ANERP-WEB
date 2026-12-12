import { redirect } from "next/navigation";
import { getPortalUser } from "@/lib/platform-auth";
import { PaypalReturnHandler } from "@/components/PaypalReturnHandler";

export const dynamic="force-dynamic";
export const metadata={title:"Confirm PayPal payment"};

export default async function PaypalReturnPage({searchParams}:{searchParams:Promise<{token?:string;payment_id?:string}>}) {
 const user=await getPortalUser();
 if(!user) redirect("/portal/signin?returnTo=%2Fportal");
 const params=await searchParams;
 return <PaypalReturnHandler orderId={params.token||""}/>;
}
