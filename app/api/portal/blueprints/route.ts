import { NextResponse } from "next/server";
import { getPortalUser } from "@/lib/platform-auth";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const user=await getPortalUser();
 if(!user)return NextResponse.json({error:"Sign in to your company portal."},{status:401});
  let base=process.env.ANERP_LICENSE_URL||"https://anerp-preview.vercel.app";
  while(base.endsWith("/"))base=base.slice(0,-1);
 try{
  const url=new URL(base+"/api/v1/blueprints");
  const incoming=new URL(request.url);
  for(const key of ["industry","company_size"]){const value=incoming.searchParams.get(key);if(value)url.searchParams.set(key,value);}
  const response=await fetch(url,{headers:{Accept:"application/json"},cache:"no-store",signal:AbortSignal.timeout(12000)});
  if(!response.ok)return NextResponse.json({error:"The PNG industry blueprint catalogue is unavailable."},{status:502});
  const data=await response.json();
  if(!Array.isArray(data.blueprints))return NextResponse.json({error:"The blueprint catalogue response is invalid."},{status:502});
  return NextResponse.json(data,{headers:{"Cache-Control":"private, no-store"}});
 }catch(error){console.error("Blueprint catalogue proxy failed:",error);return NextResponse.json({error:"The blueprint catalogue could not be reached."},{status:502});}
}
