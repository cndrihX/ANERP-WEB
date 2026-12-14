import {redirect} from "next/navigation";
import Link from "next/link";
import {auth} from "@/auth";
import {CommercialBlueprintProposal} from "@/components/CommercialBlueprintProposal";
export const metadata={title:"PNG Industry Blueprint Proposals"};
export default async function BlueprintProposalPage(){
 const session=await auth();
 if(!session?.user?.isPortalUser)redirect("/portal/signin?returnTo=%2Fportal%2Fblueprints%2Fpropose");
 if(!["company_admin","billing"].includes(String(session.user.roleCode||"")))redirect("/portal");
 return <><div className="absolute right-5 top-5 z-10"><Link href="/portal" className="rounded-full border border-white/10 bg-[#101114] px-4 py-2 text-[11px] font-semibold text-slate-300">Customer portal</Link></div><CommercialBlueprintProposal/></>;
}
