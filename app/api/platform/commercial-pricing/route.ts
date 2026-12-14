import { NextRequest, NextResponse } from "next/server";
import { db, query } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getPlatformUser("licenses.read");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const rows = await query("SELECT item_code,description,unit_price::text,is_active,updated_at FROM commercial_blueprint_pricing ORDER BY item_code");
  return NextResponse.json({ prices: rows.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: NextRequest) {
  const user = await getPlatformUser("licenses.manage");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null);
  const code = String(body?.itemCode || "");
  const description = String(body?.description || "").trim().slice(0,180);
  const amount = Number(body?.unitPrice);
  const active = body?.isActive !== false;
  if (!/^(base_license|user_seat|branch|warehouse|module:[a-z0-9_-]{2,60})$/i.test(code) ||
      !description || !Number.isFinite(amount) || amount < 0 || amount > 999999999) {
    return NextResponse.json({ error: "Enter a supported pricing code, description and valid PGK amount." }, { status: 422 });
  }
  const client = await db.connect();
  try {
    await client.query(
      `INSERT INTO commercial_blueprint_pricing(item_code,description,unit_price,is_active,updated_by)
       VALUES($1,$2,$3,$4,$5)
       ON CONFLICT(item_code) DO UPDATE SET description=EXCLUDED.description,unit_price=EXCLUDED.unit_price,
         is_active=EXCLUDED.is_active,updated_by=EXCLUDED.updated_by,updated_at=NOW()`,
      [code,description,amount.toFixed(2),active,user.id],
    );
    await client.query(
      `INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details)
       VALUES($1,'COMMERCIAL_PRICING_UPDATED','commercial_blueprint_pricing',$2,$3::jsonb)`,
      [user.id,code,JSON.stringify({ unitPrice:amount, currency:"PGK", active })],
    );
    const row = await client.query("SELECT item_code,description,unit_price::text,is_active FROM commercial_blueprint_pricing WHERE item_code=$1", [code]);
    return NextResponse.json({ ok:true, price:row.rows[0] }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Commercial pricing update failed:",error);
    return NextResponse.json({ error:"The commercial price could not be saved." }, { status:500 });
  } finally { client.release(); }
}
