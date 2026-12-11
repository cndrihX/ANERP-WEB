import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SignInPageShell } from "@/components/SignInPageShell";
export const metadata={title:"Customer portal sign-in"};
export default async function PortalSignInPage({searchParams}:{searchParams:Promise<{returnTo?:string}>}){
 const params=await searchParams;
 const returnTo=params.returnTo?.startsWith("/portal/")?params.returnTo:"/portal";
 const session=await auth();
 if(session?.user?.isPortalUser)redirect(returnTo);
 if(session?.user?.isPlatformUser)redirect("/platform");
 if(session?.user?.isDemo)redirect("/dashboard");
 return <SignInPageShell audience="portal" callbackUrl={returnTo}/>;
}
