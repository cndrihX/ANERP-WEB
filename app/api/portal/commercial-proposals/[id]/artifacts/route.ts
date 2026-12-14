import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPortalUser();
 if(!user)return NextResponse.json({error:"Sign in to your company portal."},{status:401});
 if(!user||!["company_admin","billing"].includes(user.roleCode))return NextResponse.json({error:"Company billing access is required."},{status:403});
 const {id}=await context.params;
 const result=await query(
  "SELECT proposal_number,status,license_artifact,blueprint_manifest FROM commercial_blueprint_proposals WHERE id=$1 AND company_id=$2",
  [id,user.companyId]);
 const row=result.rows[0];
 if(!row)return NextResponse.json({error:"Proposal not found."},{status:404});
 if(row.status!=="paid"||!row.license_artifact||!row.blueprint_manifest)return NextResponse.json({error:"Signed deliverables are available after verified payment."},{status:409});
 const file=request.nextUrl.searchParams.get("file")==="license"?"license":"blueprint";
 const payload=file==="license"?row.license_artifact:row.blueprint_manifest;
 const name=file==="license"?"anerp-license.json":"anerp-blueprint-manifest.json";
 return new NextResponse(JSON.stringify(payload,null,2),{headers:{"Content-Type":"application/json; charset=utf-8","Content-Disposition":'attachment; filename="'+name+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
