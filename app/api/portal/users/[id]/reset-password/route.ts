import { randomBytes } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic="force-dynamic";

export async function POST(_request:NextRequest,context:{params:Promise<{id:string}>}) {
 const portal=await getPortalUser();
 if(!portal || portal.roleCode!=="company_admin") return NextResponse.json({error:"Company administrator access is required."},{status:403});
 const {id}=await context.params;
 if(!/^\d{1,18}$/.test(id)) return NextResponse.json({error:"Invalid portal user identifier."},{status:400});
 const target=await query<{id:string;email:string}>(
  "SELECT id::text,email FROM portal_users WHERE id=$1 AND company_id=$2",
  [id,portal.companyId],
 );
 if(!target.rows[0]) return NextResponse.json({error:"Portal user not found."},{status:404});
 const temporaryPassword=randomBytes(24).toString("base64url");
 await query(
  "UPDATE portal_users SET password_hash=$3,updated_at=NOW() WHERE id=$1 AND company_id=$2",
  [id,portal.companyId,hashPassword(temporaryPassword)],
 );
 await query(
  `INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details)
   VALUES($1,'PORTAL_USER_PASSWORD_RESET','portal_users',$2,$3::jsonb)`,
  [portal.id,id,JSON.stringify({companyId:portal.companyId,email:target.rows[0].email})],
 );
 return NextResponse.json({ok:true,temporaryPassword,message:"Share this temporary password securely. The user should change it after signing in."},{headers:{"Cache-Control":"no-store"}});
}
