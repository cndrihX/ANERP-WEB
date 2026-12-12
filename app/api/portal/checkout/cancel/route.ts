import { NextRequest,NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic="force-dynamic";

export async function POST(request:NextRequest) {
 const user=await getPortalUser();
 if(!user || !["company_admin","billing"].includes(user.roleCode)) return NextResponse.json({error:"Company billing administrator access is required."},{status:403});
 const body=await request.json().catch(()=>null);
 const paymentId=typeof body?.paymentId==="string"?body.paymentId:"";
 if(!/^[0-9a-f-]{36}$/i.test(paymentId)) return NextResponse.json({error:"Invalid payment identifier."},{status:400});

 const cancelled=await query(
  `UPDATE payment_records
      SET status='failed',
          notes=concat_ws(E'\\n',notes,'Customer returned from a cancelled provider checkout.'),
          updated_at=NOW()
    WHERE id=$1 AND company_id=$2 AND created_by_portal_user=$3
      AND provider IN ('stripe','paypal') AND status='pending'
    RETURNING id::text,status`,
  [paymentId,user.companyId,user.id],
 );
 if(cancelled.rows[0]) return NextResponse.json({ok:true,status:"cancelled"},{headers:{"Cache-Control":"no-store"}});

 // A webhook can win the race with the browser return. Never overwrite a
 // payment already confirmed by the provider.
 const existing=await query<{status:string}>(
  "SELECT status FROM payment_records WHERE id=$1 AND company_id=$2 AND created_by_portal_user=$3",
  [paymentId,user.companyId,user.id],
 );
 if(!existing.rows[0]) return NextResponse.json({error:"Payment not found for this company account."},{status:404});
 return NextResponse.json({ok:true,status:existing.rows[0].status},{headers:{"Cache-Control":"no-store"}});
}
