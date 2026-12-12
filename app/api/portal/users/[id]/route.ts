import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic="force-dynamic";
const roles=["company_admin","billing","support"];

export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const portal=await getPortalUser();
 if(!portal || portal.roleCode!=="company_admin") return NextResponse.json({error:"Company administrator access is required."},{status:403});
 const {id}=await context.params;
 if(!/^\d{1,18}$/.test(id)) return NextResponse.json({error:"Invalid portal user identifier."},{status:400});
 const body=await request.json().catch(()=>null);
 if(!body || typeof body!=="object") return NextResponse.json({error:"Invalid portal user update."},{status:400});
 const current=await query<{id:string;role_code:string;is_active:boolean}>(
  "SELECT id::text,role_code,is_active FROM portal_users WHERE id=$1 AND company_id=$2",
  [id,portal.companyId],
 );
 const existing=current.rows[0];
 if(!existing) return NextResponse.json({error:"Portal user not found."},{status:404});
 const roleCode=body.roleCode===undefined?existing.role_code:String(body.roleCode);
 const isActive=body.isActive===undefined?existing.is_active:body.isActive===true;
 if(!roles.includes(roleCode)) return NextResponse.json({error:"Choose a supported portal role."},{status:422});
 if(existing.id===portal.id && (!isActive || roleCode!=="company_admin")) return NextResponse.json({error:"You cannot disable or demote your own company administrator account."},{status:409});
 if(existing.role_code==="company_admin" && (!isActive || roleCode!=="company_admin")) {
  const admins=await query<{count:string}>(
   "SELECT COUNT(*)::text AS count FROM portal_users WHERE company_id=$1 AND role_code='company_admin' AND is_active=TRUE AND id<>$2",
   [portal.companyId,id],
  );
  if(Number(admins.rows[0]?.count||0)<1) return NextResponse.json({error:"Keep at least one active company administrator on the account."},{status:409});
 }
 const updated=await query(
  `UPDATE portal_users SET role_code=$3,is_active=$4,updated_at=NOW()
    WHERE id=$1 AND company_id=$2
    RETURNING id::text,display_name,email,role_code,is_active,last_login_at,created_at`,
  [id,portal.companyId,roleCode,isActive],
 );
 await query(
  `INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details)
   VALUES($1,'PORTAL_USER_UPDATED','portal_users',$2,$3::jsonb)`,
  [portal.id,id,JSON.stringify({companyId:portal.companyId,roleCode,isActive})],
 );
 return NextResponse.json({ok:true,user:updated.rows[0]},{headers:{"Cache-Control":"no-store"}});
}
