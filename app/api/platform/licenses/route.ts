import { NextRequest, NextResponse } from "next/server";
import { db, query } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";
import { encryptPlatformSecret, hashServerValue, newLicenseKey } from "@/lib/platform-crypto";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getPlatformUser("licenses.read");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const result = await query(
    "SELECT l.id::text,l.status,l.issued_at,l.starts_at,l.expires_at,l.activated_at," +
    "l.installation_id::text,l.last_validated_at,l.notes," +
    "COALESCE(l.metadata->'operatingLocations','[]'::jsonb) AS operating_locations," +
    "c.id::text AS company_id,c.display_name AS company_name," +
    "p.code AS plan_code,p.name AS plan_name,p.duration_months," +
    "change.action AS last_change_action,change.reason AS last_change_reason," +
    "change.previous_expires_at AS previous_expires_at,change.new_expires_at AS last_change_expires_at," +
    "(change.action IN ('renew','correct_term') AND NOT COALESCE(change.is_reversed,FALSE) " +"AND l.status=change.new_status AND l.plan_code=change.new_plan_code AND l.expires_at=change.new_expires_at) AS can_rollback " +
    "FROM licenses l JOIN platform_companies c ON c.id=l.company_id " +
    "JOIN license_plans p ON p.code=l.plan_code " +
    "LEFT JOIN LATERAL (" +
    " SELECT e.action,e.reason,e.previous_expires_at,e.new_expires_at,e.new_plan_code,e.new_status," +
    " EXISTS(SELECT 1 FROM license_admin_change_events r WHERE r.reverses_event_id=e.id) AS is_reversed " +
    " FROM license_admin_change_events e WHERE e.license_id=l.id ORDER BY e.id DESC LIMIT 1" +
    ") change ON TRUE ORDER BY l.created_at DESC LIMIT 500"
  );
  return NextResponse.json({ licenses: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getPlatformUser("licenses.manage");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Only the platform super-admin may issue company licences." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid company licence request." }, { status: 400 });
  const companyId = typeof body.companyId === "string" ? body.companyId : "";
  const planCode = typeof body.planCode === "string" ? body.planCode : "";
  const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : null;
  if (!/^[0-9a-f-]{36}$/i.test(companyId) || !["ova_quarterly", "ova_half_year", "ova_annual"].includes(planCode)) {
    return NextResponse.json({ error: "Select a company and a valid subscription term." }, { status: 422 });
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const company = await client.query(
      "SELECT id::text,display_name,status FROM platform_companies WHERE id=$1 FOR UPDATE",
      [companyId],
    );
    const plan = await client.query(
      "SELECT code,name,duration_months,active FROM license_plans WHERE code=$1 FOR SHARE",
      [planCode],
    );
    if (!company.rows[0] || company.rows[0].status !== "active" || !plan.rows[0] || !plan.rows[0].active) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "The selected company or plan is inactive." }, { status: 422 });
    }

    const existing = await client.query(
      "SELECT id::text,status,expires_at FROM licenses WHERE company_id=$1 ORDER BY created_at DESC LIMIT 1 FOR UPDATE",
      [companyId],
    );
    if (existing.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({
        error: existing.rows[0].status === "revoked"
          ? "This company licence is permanently revoked and cannot be reactivated or renewed. Request a separately authorised replacement."
          : "This company already has a licence. Use the separate Renew action; issuing again will not extend it.",
        activeLicenseId: existing.rows[0].id,
        currentStatus: existing.rows[0].status,
        currentExpiry: existing.rows[0].expires_at,
      }, { status: 409 });
    }

    const locations = await client.query(
      "SELECT branch_code AS code,name,location FROM platform_branches WHERE company_id=$1 AND is_active=TRUE ORDER BY name",
      [companyId],
    );
    const metadata = { coverage: "company", operatingLocations: locations.rows };
    const licenseKey = newLicenseKey();
    const keyHash = hashServerValue("license-key", licenseKey);
    const ciphertext = encryptPlatformSecret(licenseKey);
    const inserted = await client.query(
      "INSERT INTO licenses " +
      "(company_id,plan_code,key_hash,key_ciphertext,key_encryption_version,status,starts_at,expires_at,created_by,updated_by,notes,metadata) " +
      "VALUES ($1,$2,$3,$4,1,'active',NOW(),NOW()+make_interval(months=>$5),$6,$6,$7,$8::jsonb) " +
      "RETURNING id::text,issued_at,starts_at,expires_at,status",
      [companyId, planCode, keyHash, ciphertext, plan.rows[0].duration_months, user.id, notes, JSON.stringify(metadata)],
    );
    const license = inserted.rows[0];
    await client.query(
      "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) " +
      "VALUES($1,'COMPANY_LICENSE_ISSUED','licenses',$2,$3::jsonb)",
      [user.id, license.id, JSON.stringify({
        companyId, planCode, durationMonths: plan.rows[0].duration_months,
        coverage: "company", operatingLocationCount: locations.rowCount,
      })],
    );
    await client.query("COMMIT");
    return NextResponse.json({
      ok: true, renewed: false, license, company: company.rows[0], plan: plan.rows[0],
      locationsCovered: locations.rows, licenseKey,
      keyNotice: "Your company-wide activation key is shown once. Copy it securely to the company IT administrator.",
    }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("ANERP company licence issue failed:", error);
    return NextResponse.json({ error: "The company licence could not be issued." }, { status: 500 });
  } finally {
    client.release();
  }
}
