import { randomBytes } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic="force-dynamic";
const roles=["company_admin","billing","support"];

export async function GET() {
 const portal=await getPortalUser();
 if(!portal || portal.roleCode!=="company_admin") return NextResponse.json({error:"Company administrator access is required."},{status:403});
 const result=await query(
  `SELECT id::text,display_name,email,role_code,is_active,last_login_at,created_at
     FROM portal_users WHERE company_id=$1 ORDER BY created_at ASC`,
  [portal.companyId],
 );
 return NextResponse.json({users:result.rows},{headers:{"Cache-Control":"no-store"}});
}

export async function POST(request:NextRequest) {
 const portal=await getPortalUser();
 if(!portal || portal.roleCode!=="company_admin") return NextResponse.json({error:"Company administrator access is required."},{status:403});
 const body=await request.json().catch(()=>null);
 if(!body || typeof body!=="object") return NextResponse.json({error:"Invalid portal user details."},{status:400});
 const name=typeof body.name==="string"?body.name.trim():"";
 const email=typeof body.email==="string"?body.email.trim().toLowerCase():"";
 const roleCode=String(body.roleCode||"billing");
 if(!name || name.length>160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !roles.includes(roleCode)) {
  return NextResponse.json({error:"Enter a name, valid work email and permitted portal role."},{status:422});
 }
 const temporaryPassword=randomBytes(24).toString("base64url");
 try{
  const created=await query(
   `INSERT INTO portal_users(company_id,email,display_name,password_hash,role_code)
    VALUES($1,$2,$3,$4,$5)
    RETURNING id::text,display_name,email,role_code,is_active,last_login_at,created_at`,
   [portal.companyId,email,name,hashPassword(temporaryPassword),roleCode],
  );
  await query(
   `INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details)
    VALUES($1,'PORTAL_USER_CREATED','portal_users',$2,$3::jsonb)`,
   [portal.id,created.rows[0].id,JSON.stringify({companyId:portal.companyId,email,roleCode})],
  );
  return NextResponse.json({ok:true,user:created.rows[0],temporaryPassword},{status:201,headers:{"Cache-Control":"no-store"}});
 }catch(error:any){
  if(error?.code==="23505") return NextResponse.json({error:"A portal account with this email already exists."},{status:409});
  console.error("ANERP portal user creation failed:",error);
  return NextResponse.json({error:"Portal account could not be created."},{status:500});
 }
}
