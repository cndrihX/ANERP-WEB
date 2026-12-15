import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyWebhookSignature } from "@/lib/platform-crypto";
import { fulfilPaidPayment } from "@/lib/payments";
import { fulfillCommercialProposal } from "@/lib/commercial-artifacts";
import { getPlatformRuntimeSettings } from "@/lib/platform-settings";

export const runtime="nodejs";
export const dynamic="force-dynamic";

export async function POST(request:NextRequest) {
 const raw=await request.text();
 const signature=request.headers.get("stripe-signature")||"";
 const paymentSettings=(await getPlatformRuntimeSettings()).payments;
 const secret=paymentSettings.stripeWebhookSecret;
 if(!paymentSettings.stripeEnabled) return NextResponse.json({error:"Stripe payments are disabled by ANERP Super Admin."},{status:503});
 if(!secret || !verifyWebhookSignature(raw,signature,secret,300)) return NextResponse.json({error:"Invalid Stripe signature."},{status:400});
 let event:any;
 try {event=JSON.parse(raw);} catch {return NextResponse.json({error:"Invalid event body."},{status:400});}
 if(!event?.id || typeof event.id!=="string") return NextResponse.json({error:"Stripe event identifier missing."},{status:400});
 const paidTypes=new Set(["checkout.session.completed","checkout.session.async_payment_succeeded"]);
 const unpaidTypes=new Set(["checkout.session.expired","checkout.session.async_payment_failed"]);
 const object=event.data?.object||{};
 const commercialId=String(object.metadata?.commercial_proposal_id||"");
 if(commercialId){
  if(!/^[0-9a-f-]{36}$/i.test(commercialId))return NextResponse.json({error:"Commercial proposal metadata is invalid."},{status:422});
  if(!paidTypes.has(event.type)&&!unpaidTypes.has(event.type))return NextResponse.json({received:true,ignored:true});
  const client=await db.connect();
  try{
   await client.query("BEGIN");
   const found=await client.query(
    "SELECT id::text,status,payment_status,payment_provider,stripe_checkout_session_id,total_amount::text FROM commercial_blueprint_proposals WHERE id=$1 FOR UPDATE",
    [commercialId]);
   const proposal=found.rows[0];
   if(!proposal||proposal.status!=="approved"||proposal.payment_provider!=="stripe"||proposal.stripe_checkout_session_id!==String(object.id||"")){
    await client.query("ROLLBACK");return NextResponse.json({error:"Stripe checkout does not match an approved commercial proposal."},{status:409});
   }
   const payloadHash=createHash("sha256").update(raw).digest("hex");
   if(unpaidTypes.has(event.type)){
    const inserted=await client.query(
     "INSERT INTO commercial_payment_events(proposal_id,provider,provider_event_id,event_type,payload_sha256) VALUES($1,'stripe',$2,$3,$4) ON CONFLICT(provider,provider_event_id) DO NOTHING RETURNING id",
     [commercialId,event.id,event.type,payloadHash]);
    if(!inserted.rowCount){await client.query("COMMIT");return NextResponse.json({received:true,duplicate:true});}
    await client.query("UPDATE commercial_blueprint_proposals SET payment_status='rejected',review_notes=COALESCE(review_notes,'') || E'\\nStripe checkout expired or payment failed.',updated_at=NOW() WHERE id=$1 AND payment_status='pending'",[commercialId]);
    await client.query("COMMIT");
    return NextResponse.json({received:true,cancelled:true});
   }
   if(object.payment_status!=="paid"||String(object.currency||"").toLowerCase()!=="pgk"||
      !Number.isSafeInteger(Number(object.amount_total))||
      Number(object.amount_total)!==Math.round(Number(proposal.total_amount)*100)){
    await client.query("ROLLBACK");
    return NextResponse.json({error:"Stripe paid amount or currency does not match the approved PGK quote."},{status:422});
   }
   const inserted=await client.query(
    "INSERT INTO commercial_payment_events(proposal_id,provider,provider_event_id,event_type,payload_sha256) VALUES($1,'stripe',$2,$3,$4) ON CONFLICT(provider,provider_event_id) DO NOTHING RETURNING id",
    [commercialId,event.id,event.type,payloadHash]);
   if(!inserted.rowCount){await client.query("COMMIT");return NextResponse.json({received:true,duplicate:true});}
   if(proposal.payment_status!=="pending"){
    await client.query("ROLLBACK");return NextResponse.json({error:"Commercial proposal is not awaiting Stripe payment."},{status:409});
   }
   await client.query("UPDATE commercial_blueprint_proposals SET payment_status='pending_review',payment_verified_at=NOW(),updated_at=NOW() WHERE id=$1",[commercialId]);
   const result=await fulfillCommercialProposal(client,commercialId,null);
   await client.query("COMMIT");
   return NextResponse.json({received:true,processed:true,licenseIssued:Boolean(result.licenseId),proposalId:commercialId});
  }catch(error){
   await client.query("ROLLBACK").catch(()=>undefined);
   console.error("ANERP commercial Stripe webhook processing failed:",error);
   return NextResponse.json({error:"Commercial payment event processing failed."},{status:500});
  }finally{client.release();}
 }
 const paymentId=String(object.metadata?.payment_id||object.client_reference_id||"");
 if(unpaidTypes.has(event.type)) {
  if(!/^[0-9a-f-]{36}$/i.test(paymentId)) return NextResponse.json({error:"Expired Stripe checkout metadata is invalid."},{status:422});
  const client=await db.connect();
  try {
   await client.query("BEGIN");
   const inserted=await client.query(
    `INSERT INTO payment_events(provider,event_id,event_type,payload_hash)
     VALUES('stripe',$1,$2,$3) ON CONFLICT(provider,event_id) DO NOTHING RETURNING id`,
    [event.id,event.type,createHash("sha256").update(raw).digest("hex")],
   );
   if(!inserted.rowCount) {await client.query("COMMIT");return NextResponse.json({received:true,duplicate:true});}
   await client.query(
    `UPDATE payment_records SET status='failed',notes=concat_ws(E'\\n',notes,'Stripe checkout expired or payment failed.'),updated_at=NOW()
      WHERE id=$1 AND provider='stripe' AND status='pending'`,
    [paymentId],
   );
   await client.query("COMMIT");
   return NextResponse.json({received:true,cancelled:true});
  } catch(error) {
   await client.query("ROLLBACK").catch(()=>undefined);
   console.error("ANERP Stripe expiry processing failed:",error);
   return NextResponse.json({error:"Stripe expiry event processing failed."},{status:500});
  } finally {client.release();}
 }
 if(!paidTypes.has(event.type)) return NextResponse.json({received:true,ignored:true});
 if(!/^[0-9a-f-]{36}$/i.test(paymentId) || object.payment_status!=="paid" && event.type==="checkout.session.completed") {
   return NextResponse.json({error:"Paid Stripe checkout metadata is invalid."},{status:422});
 }
 const client=await db.connect();
 try {
  await client.query("BEGIN");
  const payloadHash=createHash("sha256").update(raw).digest("hex");
  const inserted=await client.query(
   `INSERT INTO payment_events (provider,event_id,event_type,payload_hash)
    VALUES ('stripe',$1,$2,$3) ON CONFLICT (provider,event_id) DO NOTHING RETURNING id`,
   [event.id,event.type,payloadHash],
  );
  if(!inserted.rowCount) {await client.query("COMMIT");return NextResponse.json({received:true,duplicate:true});}
  await client.query(
   `UPDATE payment_records SET external_reference=COALESCE(external_reference,$2),updated_at=NOW()
     WHERE id=$1 AND provider='stripe'`,
   [paymentId,String(object.id||"")],
  );
  const result=await fulfilPaidPayment(client,paymentId,null);
  await client.query("COMMIT");
  return NextResponse.json({received:true,processed:true,licenseIssued:Boolean(result.license)});
 } catch(error) {
  await client.query("ROLLBACK").catch(()=>undefined);
  console.error("ANERP Stripe webhook processing failed:",error);
  return NextResponse.json({error:"Payment event processing failed."},{status:500});
 } finally {client.release();}
}
