import { NextRequest,NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";
import { decryptReceipt } from "@/lib/platform-crypto";
import { fulfillCommercialProposal } from "@/lib/commercial-artifacts";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(_request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPlatformUser("payments.read");
 if(!user||user.roleCode!=="super_admin")return NextResponse.json({error:"Forbidden"},{status:403});
 const {id}=await context.params;
 const result=await db.query("SELECT receipt_ciphertext,receipt_mime,receipt_filename FROM commercial_blueprint_proposals WHERE id=$1 AND payment_provider='eft'",[id]);
 const row=result.rows[0];
 if(!row?.receipt_ciphertext)return NextResponse.json({error:"Remittance proof not found."},{status:404});
 try{
  const bytes=Buffer.from(decryptReceipt(row.receipt_ciphertext),"base64");
  return new NextResponse(bytes,{headers:{"Content-Type":row.receipt_mime||"application/octet-stream","Content-Disposition":'inline; filename="'+String(row.receipt_filename||"remittance").replace(/["\\\\]/g,"_")+'"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(error){console.error("Commercial EFT proof decrypt failed:",error);return NextResponse.json({error:"Remittance proof could not be decrypted."},{status:500});}
}
export async function PATCH(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPlatformUser("payments.review");
 if(!user||user.roleCode!=="super_admin")return NextResponse.json({error:"Only the Super Admin can verify remittance proof."},{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Invalid proposal identifier."},{status:400});
 const body=await request.json().catch(()=>null);
 const action=String(body?.action||"");
 const note=String(body?.note||"").trim().slice(0,1000);
 if(!["verify","reject"].includes(action))return NextResponse.json({error:"Choose verify or reject."},{status:422});
 if(action==="reject"&&!note)return NextResponse.json({error:"Provide a rejection reason."},{status:422});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  const result=await client.query("SELECT id::text,status,payment_status,payment_provider,receipt_sha256 FROM commercial_blueprint_proposals WHERE id=$1 FOR UPDATE",[id]);
  const row=result.rows[0];
  if(!row){await client.query("ROLLBACK");return NextResponse.json({error:"Proposal not found."},{status:404});}
  if(row.status!=="approved"||row.payment_provider!=="eft"||row.payment_status!=="pending_review"||!row.receipt_sha256){await client.query("ROLLBACK");return NextResponse.json({error:"This proposal has no pending EFT proof to review."},{status:409});}
  if(action==="reject"){
   await client.query("UPDATE commercial_blueprint_proposals SET payment_status='rejected',review_notes=$2,updated_at=NOW() WHERE id=$1",[id,note]);
   await client.query("INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_EFT_REJECTED','commercial_blueprint_proposals',$2,$3::jsonb)",[user.id,id,JSON.stringify({note})]);
   await client.query("COMMIT");
   return NextResponse.json({ok:true,paymentStatus:"rejected"},{headers:{"Cache-Control":"no-store"}});
  }
  if(process.env.PNG_BANK_TEST_MODE?.trim().toLowerCase()==="true"){
   await client.query("ROLLBACK");
   return NextResponse.json({error:"This is a TEST ONLY bank account. Remittance proof cannot be verified or used to issue signed OVA deliverables."},{status:409});
  }
  const eventId="eft-verification:"+id;
  const inserted=await client.query(
   "INSERT INTO commercial_payment_events(proposal_id,provider,provider_event_id,event_type,payload_sha256) VALUES($1,'eft',$2,'super_admin.verified',$3) ON CONFLICT(provider,provider_event_id) DO NOTHING RETURNING id",
   [id,eventId,row.receipt_sha256]);
  if(!inserted.rowCount){await client.query("ROLLBACK");return NextResponse.json({error:"This EFT verification event has already been processed."},{status:409});}
  await client.query("UPDATE commercial_blueprint_proposals SET payment_status='pending_review',payment_verified_by=$2,payment_verified_at=NOW(),updated_at=NOW() WHERE id=$1",[id,user.id]);
  const fulfilled=await fulfillCommercialProposal(client,id,Number(user.id));
  await client.query("INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_EFT_VERIFIED_AND_LICENSE_ISSUED','commercial_blueprint_proposals',$2,$3::jsonb)",[user.id,id,JSON.stringify({licenseId:fulfilled.licenseId,artifactKinds:["license","blueprint-manifest"]})]);
  await client.query("COMMIT");
  return NextResponse.json({ok:true,paymentStatus:"paid",licenseId:fulfilled.licenseId},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  await client.query("ROLLBACK").catch(()=>undefined);
  console.error("Commercial EFT verification failed:",error);
  return NextResponse.json({error:"EFT payment verification could not be completed."},{status:500});
 }finally{client.release();}
}
