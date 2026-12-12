import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic="force-dynamic";

export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}) {
 const portal=await getPortalUser();
 if(!portal || !["company_admin","support"].includes(portal.roleCode)) return NextResponse.json({error:"Company administrator or support portal access is required."},{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({error:"Invalid ticket id."},{status:400});
 const body=await request.json().catch(()=>null);
 if(body?.agreeToBillable!==true) return NextResponse.json({error:"Explicit agreement to the published hourly support rate is required."},{status:422});

 const ticket=await query<{id:string;status:string;billable:boolean}>(
  "SELECT id::text,status,billable FROM support_tickets WHERE id=$1 AND company_id=$2",
  [id,portal.companyId],
 );
 if(!ticket.rows[0]) return NextResponse.json({error:"Ticket not found."},{status:404});
 if(ticket.rows[0].status==="closed") return NextResponse.json({error:"A closed ticket cannot be approved for additional billable work."},{status:409});
 if(ticket.rows[0].billable) return NextResponse.json({ok:true,alreadyBillable:true},{headers:{"Cache-Control":"no-store"}});

 const setting=await query<{value:any}>("SELECT value FROM platform_settings WHERE key='support_hourly_rate' LIMIT 1");
 const config=setting.rows[0]?.value;
 const rate=Number(config?.amount||0);
 const currency=String(config?.currency||"PGK");
 if(!Number.isFinite(rate)||rate<=0) return NextResponse.json({error:"ANERP has not configured an hourly support rate yet."},{status:409});

 await query(
  `INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details)
   SELECT $1,'SUPPORT_TICKET_BILLABLE_CONSENT','support_tickets',$2,$3::jsonb
   WHERE NOT EXISTS (
     SELECT 1 FROM platform_audit_log
      WHERE action='SUPPORT_TICKET_BILLABLE_CONSENT'
        AND resource_type='support_tickets' AND resource_id=$2
   )`,
  [portal.id,id,JSON.stringify({
   companyId:portal.companyId,
   portalUserId:portal.id,
   hourlyRate:rate,
   currency,
   consentText:"I agree to chargeable support at the published hourly rate. Billable minutes are aggregated and rounded up to the next full hour."
  })],
 );
 return NextResponse.json({ok:true,hourlyRate:rate,currency,message:"Your consent is recorded. ANERP support must approve the ticket as billable before chargeable time can be recorded."},{headers:{"Cache-Control":"no-store"}});
}
