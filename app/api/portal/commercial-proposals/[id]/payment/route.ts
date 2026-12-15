import { createHash } from "node:crypto";
import { NextRequest,NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";
import { encryptReceipt } from "@/lib/platform-crypto";
import { getPlatformRuntimeSettings } from "@/lib/platform-settings";
import { isCommercialArtifactSignerReady } from "@/lib/commercial-artifacts";
export const runtime="nodejs";
export const dynamic="force-dynamic";
function bankInstructionsConfigured(){
 return [process.env.PNG_BANK_NAME,process.env.PNG_BANK_ACCOUNT_NAME,process.env.PNG_BANK_ACCOUNT_NUMBER,process.env.PNG_BANK_BRANCH].every(value=>Boolean(value?.trim()));
}
function receiptMime(buffer:Buffer){
 if(buffer.subarray(0,5).toString("ascii")==="%PDF-")return "application/pdf";
 if(buffer.length>=8&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return "image/png";
 if(buffer.length>=3&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255)return "image/jpeg";
 return null;
}
export async function GET(_request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPortalUser();
 if(!user)return NextResponse.json({error:"Sign in to your company portal."},{status:401});
 const {id}=await context.params;
 const found=await db.query("SELECT id FROM commercial_blueprint_proposals WHERE id=$1 AND company_id=$2 AND status='approved'",[id,user.companyId]);
 if(!found.rows[0])return NextResponse.json({error:"Approved proposal not found."},{status:404});
 if(!bankInstructionsConfigured())return NextResponse.json({error:"PNG bank remittance instructions have not been configured by ANERP Super Admin."},{status:503});
 const settings=await getPlatformRuntimeSettings();
 const testMode=process.env.PNG_BANK_TEST_MODE?.trim().toLowerCase()==="true";
 return NextResponse.json({bankInstructions:{
  bankName:process.env.PNG_BANK_NAME?.trim()||"",
  accountName:process.env.PNG_BANK_ACCOUNT_NAME?.trim()||"",
  accountNumber:process.env.PNG_BANK_ACCOUNT_NUMBER?.trim()||"",
  branch:process.env.PNG_BANK_BRANCH?.trim()||"",
  referencePrefix:"ANERP",
  testMode
 },paymentMethods:{
  eft:true,
  stripe:Boolean(settings.payments.stripeEnabled&&settings.payments.stripeSecretKey&&settings.payments.stripeWebhookSecret)
 }},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:NextRequest,context:{params:Promise<{id:string}>}){
 const user=await getPortalUser();
 if(!user||!["company_admin","billing"].includes(user.roleCode))return NextResponse.json({error:"Company billing administrator access is required."},{status:403});
 const {id}=await context.params;
 if(!/^[0-9a-f-]{36}$/i.test(id))return NextResponse.json({error:"Invalid proposal identifier."},{status:400});
 if(!(await isCommercialArtifactSignerReady()))return NextResponse.json({error:"Commercial licence signing is not configured with a valid RSA private key. Payments are temporarily unavailable; contact ANERP billing."},{status:503});
 const contentType=request.headers.get("content-type")||"";
 if(contentType.includes("multipart/form-data")&&!bankInstructionsConfigured())return NextResponse.json({error:"PNG bank remittance instructions have not been configured by ANERP Super Admin."},{status:503});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  const found=await client.query("SELECT id::text,status,payment_status,total_amount::text,currency,proposal_number FROM commercial_blueprint_proposals WHERE id=$1 AND company_id=$2 FOR UPDATE",[id,user.companyId]);
  const proposal=found.rows[0];
  if(!proposal){await client.query("ROLLBACK");return NextResponse.json({error:"Proposal not found."},{status:404});}
  if(proposal.status!=="approved"||!["unpaid","rejected"].includes(proposal.payment_status)){
   await client.query("ROLLBACK");return NextResponse.json({error:"Only approved proposals without a pending payment can be paid."},{status:409});
  }
  const settings=await getPlatformRuntimeSettings();
  let origin=process.env.NEXT_PUBLIC_SITE_URL||request.nextUrl.origin;
  while(origin.endsWith("/"))origin=origin.slice(0,-1);
  if(contentType.includes("multipart/form-data")){
   const form=await request.formData();
   const receipt=form.get("receipt");
   if(!(receipt instanceof File)||receipt.size<1||receipt.size>5*1024*1024){await client.query("ROLLBACK");return NextResponse.json({error:"Upload a PDF, PNG or JPG remittance proof no larger than 5 MB."},{status:422});}
   const raw=Buffer.from(await receipt.arrayBuffer());
   const mime=receiptMime(raw);
   if(!mime){await client.query("ROLLBACK");return NextResponse.json({error:"The proof file content is not a supported PDF, PNG or JPG."},{status:415});}
   const reference=String(form.get("paymentReference")||"").trim().slice(0,120);
   const bank=String(form.get("bankName")||"").trim().slice(0,120);
   const remittanceDate=String(form.get("remittanceDate")||"");
   const date=new Date(\`${remittanceDate}T00:00:00.000Z\`);
   const validDate=/^\d{4}-\d{2}-\d{2}$/.test(remittanceDate)
     &&Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===remittanceDate;
   if(reference.length<3||!validDate){await client.query("ROLLBACK");return NextResponse.json({error:"Enter the bank reference and remittance date."},{status:422});}
   const name=receipt.name.replace(/[^A-Za-z0-9._-]/g,"_").slice(0,160)||"bank-remittance";
   await client.query(
    \`UPDATE commercial_blueprint_proposals SET payment_provider='eft',payment_status='pending_review',
      payment_reference=$3,bank_name=$4,remittance_date=$5,receipt_ciphertext=$6,receipt_mime=$7,
      receipt_filename=$8,receipt_sha256=$9,updated_at=NOW() WHERE id=$1 AND company_id=$2\`,
    [id,user.companyId,reference,bank||null,remittanceDate,encryptReceipt(raw.toString("base64")),mime,name,createHash("sha256").update(raw).digest("hex")]);
   await client.query("INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_EFT_PROOF_UPLOADED','commercial_blueprint_proposals',$2,$3::jsonb)",[user.id,id,JSON.stringify({reference,bank,sha256:createHash("sha256").update(raw).digest("hex")})]);
   await client.query("COMMIT");
   return NextResponse.json({ok:true,paymentStatus:"pending_review",message:"Remittance proof submitted for Super Admin verification."},{headers:{"Cache-Control":"no-store"}});
  }
  const body=await request.json().catch(()=>null);
  if(body?.provider!=="stripe"){await client.query("ROLLBACK");return NextResponse.json({error:"Choose PNG bank EFT or Stripe checkout."},{status:422});}
  if(!settings.payments.stripeEnabled||!settings.payments.stripeSecretKey||!settings.payments.stripeWebhookSecret){await client.query("ROLLBACK");return NextResponse.json({error:"Stripe has not been configured by the Super Admin."},{status:503});}
  const amount=Number(proposal.total_amount);
  const params=new URLSearchParams();
  params.set("mode","payment");
  params.set("success_url",origin+"/portal?commercial_checkout=success&proposal_id="+id);
  params.set("cancel_url",origin+"/portal/blueprints?checkout=cancelled&proposal_id="+id);
  params.set("client_reference_id",id);
  params.set("line_items[0][quantity]","1");
  params.set("line_items[0][price_data][currency]","pgk");
  params.set("line_items[0][price_data][unit_amount]",String(Math.round(amount*100)));
  params.set("line_items[0][price_data][product_data][name]","ANERP commercial proposal "+proposal.proposal_number);
  params.set("line_items[0][price_data][product_data][description]","PNG industry blueprint and company OVA licence including 10% GST");
  params.set("metadata[commercial_proposal_id]",id);
  params.set("payment_intent_data[metadata][commercial_proposal_id]",id);
  const created=await fetch("https://api.stripe.com/v1/checkout/sessions",{method:"POST",headers:{Authorization:"Bearer "+settings.payments.stripeSecretKey,"Content-Type":"application/x-www-form-urlencoded"},body:params.toString(),cache:"no-store",signal:AbortSignal.timeout(15000)});
  const session=await created.json() as {id?:string;url?:string;error?:{message?:string}};
  if(!created.ok||!session.id||!session.url){await client.query("ROLLBACK");return NextResponse.json({error:session.error?.message||"Stripe checkout could not be created."},{status:502});}
  await client.query("UPDATE commercial_blueprint_proposals SET payment_provider='stripe',payment_status='pending',stripe_checkout_session_id=$2,updated_at=NOW() WHERE id=$1",[id,session.id]);
  await client.query("INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details) VALUES($1,'COMMERCIAL_STRIPE_CHECKOUT_CREATED','commercial_blueprint_proposals',$2,$3::jsonb)",[user.id,id,JSON.stringify({stripeSessionId:session.id,amount,currency:"PGK"})]);
  await client.query("COMMIT");
  return NextResponse.json({ok:true,checkoutUrl:session.url},{headers:{"Cache-Control":"no-store"}});
 }catch(error){
  await client.query("ROLLBACK").catch(()=>undefined);
  console.error("Commercial proposal payment could not be created:",error);
  return NextResponse.json({error:"The proposal payment could not be started."},{status:500});
 }finally{client.release();}
}
