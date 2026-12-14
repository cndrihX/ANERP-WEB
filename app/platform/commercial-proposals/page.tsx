import {redirect} from "next/navigation";
import {auth} from "@/auth";
import {CommercialProposalQueue} from "@/components/CommercialProposalQueue";
export const metadata={title:"Commercial Blueprint Proposals"};
export default async function CommercialProposalsPage(){
 const session=await auth();
 if(!session?.user?.isPlatformUser)redirect("/signin");
 if(session.user.roleCode!=="super_admin")redirect("/platform/support");
 return <CommercialProposalQueue/>;
}
