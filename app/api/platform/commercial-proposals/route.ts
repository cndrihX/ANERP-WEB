import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";
export const dynamic="force-dynamic";
export async function GET(){
 const user=await getPlatformUser("licenses.read");
 if(!user||user.roleCode!=="super_admin")return NextResponse.json({error:"Forbidden"},{status:403});
 const result=await query(
  `SELECT p.id::text,p.proposal_number,p.company_id::text,p.blueprint_code,p.blueprint_version,
          p.industry,p.company_size,p.blueprint_snapshot,p.graph_snapshot,p.enabled_modules,
          p.max_users,p.branch_count,p.warehouse_count,p.term_months,p.status,p.currency,
          p.subtotal::text,p.gst_rate::text,p.gst_amount::text,p.total_amount::text,p.pricing_snapshot,
          p.review_notes,p.payment_provider,p.payment_status,p.payment_reference,p.bank_name,
          p.remittance_date,p.receipt_filename,p.receipt_mime,p.receipt_sha256,
          p.created_at,p.reviewed_at,p.paid_at,p.artifacts_issued_at,
          c.display_name AS company_name,c.legal_name,
          u.display_name AS requester_name,u.email AS requester_email
     FROM commercial_blueprint_proposals p
     JOIN platform_companies c ON c.id=p.company_id
     LEFT JOIN portal_users u ON u.id=p.submitted_by_portal_user
    ORDER BY CASE WHEN p.status='submitted' THEN 0 WHEN p.status='approved' THEN 1 ELSE 2 END,p.created_at DESC
    LIMIT 300`);
 return NextResponse.json({proposals:result.rows},{headers:{"Cache-Control":"no-store"}});
}
