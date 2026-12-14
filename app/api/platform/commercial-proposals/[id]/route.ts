import { NextRequest,NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";
// Quote math is shared by the Super Admin approval path and Node regression checks.
// The quote is locked into the proposal before either payment provider is offered.
import { calculateCommercialQuote } from "@/lib/commercial-pricing-core";
export const dynamic="force-dynamic";
export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPlatformUser("licenses.manage");
 if(!user||user.roleCode!=="super_admin")return NextResponse.json({error:"Forbidden"},{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Invalid proposal identifier."},{status:400});
 const body=await request.json().catch(()=>null);
 const action=String(body?.action||"");
 const notes=typeof body?.reviewNotes==="string"?body.reviewNotes.trim().slice(0,1500):"";
 if(!["approve","decline"].includes(action))return NextResponse.json({error:"Choose approve or decline."},{status:422});
 if(action==="decline"&&!notes)return NextResponse.json({error:"Provide a reason when declining a proposal."},{status:422});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  const found=await client.query("SELECT * FROM commercial_blueprint_proposals WHERE id=$1 FOR UPDATE",[id]);
  const proposal=found.rows[0];
  if(!proposal){await client.query("ROLLBACK");return NextResponse.json({error:"Proposal not found."},{status:404});}
  if(proposal.status!=="submitted"){await client.query("ROLLBACK");return NextResponse.json({error:"Only submitted proposals can be reviewed."},{status:409});}
  if(action==="decline"){
   const updated=await client.query(
    "UPDATE commercial_blueprint_proposals SET status='declined',review_notes=$2,reviewed_by=$3,reviewed_at=NOW(),updated_at=NOW() WHERE id=$1 RETURNING id::text,status,reviewed_at",
    [id,notes,user.id]);
   await client.query(
    "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_BLUEPRINT_PROPOSAL_DECLINED','commercial_blueprint_proposals',$2,$3::jsonb)",
    [user.id,id,JSON.stringify({reviewNotes:notes})]);
   await client.query("COMMIT");
   return NextResponse.json({ok:true,proposal:updated.rows[0]},{headers:{"Cache-Control":"no-store"}});
  }
  const prices=await client.query("SELECT item_code,description,unit_price::text,is_active FROM commercial_blueprint_pricing WHERE is_active=TRUE");
  let quote;
  try{
   quote=calculateCommercialQuote({
    maxUsers:Number(proposal.max_users),branchCount:Number(proposal.branch_count),
    warehouseCount:Number(proposal.warehouse_count),termMonths:Number(proposal.term_months),
    modules:Array.isArray(proposal.enabled_modules)?proposal.enabled_modules:[]
   },prices.rows);
  }catch(error){
   await client.query("ROLLBACK");
   return NextResponse.json({error:error instanceof Error?error.message:"Commercial pricing is incomplete."},{status:409});
  }
  const updated=await client.query(
   `UPDATE commercial_blueprint_proposals
       SET status='approved',subtotal=$2,gst_rate=0.1000,gst_amount=$3,total_amount=$4,
           pricing_snapshot=$5::jsonb,review_notes=$6,reviewed_by=$7,reviewed_at=NOW(),updated_at=NOW()
     WHERE id=$1 RETURNING id::text,proposal_number,status,currency,subtotal::text,gst_rate::text,gst_amount::text,total_amount::text,reviewed_at`,
   [id,quote.subtotal,quote.gstAmount,quote.totalAmount,JSON.stringify(quote),notes||null,user.id]);
  await client.query(
   "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_BLUEPRINT_PROPOSAL_APPROVED','commercial_blueprint_proposals',$2,$3::jsonb)",
   [user.id,id,JSON.stringify({currency:"PGK",gstRate:0.10,subtotal:quote.subtotal,gstAmount:quote.gstAmount,totalAmount:quote.totalAmount,lineItems:quote.lineItems})]);
  await client.query("COMMIT");
  return NextResponse.json({ok:true,proposal:updated.rows[0],quote},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  await client.query("ROLLBACK").catch(()=>undefined);
  console.error("Commercial proposal review failed:",error);
  return NextResponse.json({error:"The proposal could not be reviewed."},{status:500});
 }finally{client.release();}
}
