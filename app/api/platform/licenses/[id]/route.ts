import { NextRequest, NextResponse } from "next/server";
import { db, query } from "@/lib/db";
import { getPlatformUser } from "@/lib/platform-auth";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PLAN_CODES = ["ova_quarterly", "ova_half_year", "ova_annual"];

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getPlatformUser("licenses.read");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid licence identifier." }, { status: 400 });
  const result = await query(
    "SELECT id,action,reason,previous_plan_code,new_plan_code,previous_status,new_status," +
    "previous_expires_at,new_expires_at,reverses_event_id,created_at " +
    "FROM license_admin_change_events WHERE license_id=$1 ORDER BY id DESC LIMIT 50",
    [id],
  );
  return NextResponse.json({ history: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await getPlatformUser("licenses.manage");
  if (!user || user.roleCode !== "super_admin") return NextResponse.json({ error: "Only the platform super-admin may change licences." }, { status: 403 });
  const { id } = await context.params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid licence identifier." }, { status: 400 });
  const bodyValue = await request.json().catch(() => null);
  if (!bodyValue || typeof bodyValue !== "object") return NextResponse.json({ error: "Invalid licence action." }, { status: 400 });
  const body = bodyValue as Record<string, unknown>;
  const action = String(body.action || "");
  const client = await db.connect();

  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT id::text,status,plan_code,starts_at,expires_at FROM licenses WHERE id=$1 FOR UPDATE",
      [id],
    );
    if (!found.rows[0]) {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Licence not found." }, { status: 404 });
    }
    const current = found.rows[0];

    // Revocation is terminal for this licence. Do not let suspend, activate,
    // renewal, term correction, rollback or activation reset downgrade a ban.
    if (current.status === "revoked") {
      await client.query("ROLLBACK");
      return NextResponse.json({
        error: "This licence is permanently revoked and cannot be reactivated or modified. Issue a separately authorised replacement if required.",
      }, { status: 409 });
    }

    if (["renew", "correct_term", "rollback_change"].includes(action)) {
      const idempotencyKey = typeof body.idempotencyKey === "string" ? body.idempotencyKey : "";
      const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 1000) : "";
      if (!UUID.test(idempotencyKey)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "A valid idempotency key is required." }, { status: 422 });
      }
      if (reason.length < 10) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Enter a reason of at least 10 characters for the audit record." }, { status: 422 });
      }

      const priorOperation = await client.query(
        "SELECT id,license_id::text,action,previous_plan_code,new_plan_code,previous_expires_at,new_expires_at " +
        "FROM license_admin_change_events WHERE idempotency_key=$1",
        [idempotencyKey],
      );
      if (priorOperation.rows[0]) {
        const prior = priorOperation.rows[0];
        if (prior.license_id !== id || prior.action !== action) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "This idempotency key was already used for a different licence operation." }, { status: 409 });
        }
        await client.query("COMMIT");
        return NextResponse.json({ ok: true, duplicate: true, change: prior }, { headers: { "Cache-Control": "no-store" } });
      }

      const planCode = typeof body.planCode === "string" ? body.planCode : "";
      let targetPlanCode = current.plan_code;
      let targetExpiry: string;
      let targetStatus = current.status;
      let reversesEventId: number | null = null;

      if (action === "renew" && ["suspended", "revoked"].includes(current.status)) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "A revoked licence cannot be renewed. Review the revocation and issue a separately authorised replacement." }, { status: 409 });
      }
      if (action === "renew" || action === "correct_term") {
        if (!PLAN_CODES.includes(planCode)) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "Select a valid subscription term." }, { status: 422 });
        }
        const planResult = await client.query(
          "SELECT code,duration_months,active FROM license_plans WHERE code=$1 FOR SHARE",
          [planCode],
        );
        if (!planResult.rows[0] || !planResult.rows[0].active) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "The selected subscription plan is inactive." }, { status: 422 });
        }
        targetPlanCode = planCode;
        if (action === "renew") {
          const updated = await client.query(
            "UPDATE licenses SET plan_code=$2,expires_at=GREATEST(expires_at,NOW())+make_interval(months=>$3)," +
            "status='active',updated_by=$4,updated_at=NOW() WHERE id=$1 " +
            "RETURNING id::text,status,plan_code,starts_at,expires_at",
            [id, planCode, planResult.rows[0].duration_months, user.id],
          );
          targetExpiry = updated.rows[0].expires_at;
          targetStatus = updated.rows[0].status;
        } else {
          const updated = await client.query(
            "UPDATE licenses SET plan_code=$2,expires_at=starts_at+make_interval(months=>$3)," +
            "updated_by=$4,updated_at=NOW() WHERE id=$1 " +
            "RETURNING id::text,status,plan_code,starts_at,expires_at",
            [id, planCode, planResult.rows[0].duration_months, user.id],
          );
          targetExpiry = updated.rows[0].expires_at;
          targetStatus = updated.rows[0].status;
        }
      } else {
        const latest = await client.query(
          "SELECT e.id,e.action,e.previous_plan_code,e.new_plan_code,e.previous_status,e.new_status," +
          "e.previous_expires_at,e.new_expires_at," +
          "EXISTS(SELECT 1 FROM license_admin_change_events r WHERE r.reverses_event_id=e.id) AS already_reversed " +
          "FROM license_admin_change_events e WHERE e.license_id=$1 AND e.action IN ('renew','correct_term') " +
          "ORDER BY e.id DESC LIMIT 1",
          [id],
        );
        const change = latest.rows[0];
        if (!change || change.already_reversed) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "There is no latest term change available to undo." }, { status: 409 });
        }
        const sameExpiry = new Date(current.expires_at).getTime() === new Date(change.new_expires_at).getTime();
        if (!sameExpiry || current.plan_code !== change.new_plan_code || current.status !== change.new_status) {
          await client.query("ROLLBACK");
          return NextResponse.json({ error: "The licence changed after that term operation. Refresh the register; this change can no longer be safely undone." }, { status: 409 });
        }
        reversesEventId = Number(change.id);
        targetPlanCode = change.previous_plan_code;
        targetStatus = change.previous_status;
        const restored = await client.query(
          "UPDATE licenses SET plan_code=$2,expires_at=$3,status=$4,updated_by=$5,updated_at=NOW() " +
          "WHERE id=$1 RETURNING id::text,status,plan_code,starts_at,expires_at",
          [id, change.previous_plan_code, change.previous_expires_at, change.previous_status, user.id],
        );
        targetExpiry = restored.rows[0].expires_at;
      }

      const event = await client.query(
        "INSERT INTO license_admin_change_events " +
        "(license_id,action,idempotency_key,actor_platform_user_id,reason,previous_plan_code,new_plan_code," +
        "previous_status,new_status,previous_expires_at,new_expires_at,reverses_event_id) " +
        "VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) " +
        "RETURNING id,action,reason,previous_plan_code,new_plan_code,previous_expires_at,new_expires_at,created_at",
        [id, action, idempotencyKey, user.id, reason, current.plan_code, targetPlanCode,
          current.status, targetStatus, current.expires_at, targetExpiry, reversesEventId],
      );
      await client.query(
        "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) " +
        "VALUES($1,$2,'licenses',$3,$4::jsonb)",
        [user.id, "LICENSE_" + action.toUpperCase(), id, JSON.stringify({
          reason, eventId: event.rows[0].id, previousPlanCode: current.plan_code,
          newPlanCode: targetPlanCode, previousExpiry: current.expires_at,
          newExpiry: targetExpiry, reversesEventId,
        })],
      );
      await client.query("COMMIT");
      return NextResponse.json({ ok: true, license: { id, status: targetStatus, plan_code: targetPlanCode, expires_at: targetExpiry }, change: event.rows[0] }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "suspend" || action === "revoke" || action === "activate") {
      const status = action === "suspend" ? "suspended" : action === "revoke" ? "revoked" : "active";
      if (action === "activate" && new Date(current.expires_at).getTime() <= Date.now()) {
        await client.query("ROLLBACK");
        return NextResponse.json({ error: "Expired licences must be renewed, not simply reactivated." }, { status: 409 });
      }
      await client.query(
        "UPDATE licenses SET status=$2,updated_by=$3,updated_at=NOW() WHERE id=$1",
        [id, status, user.id],
      );
      await client.query(
        "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) " +
        "VALUES($1,$2,'licenses',$3,$4::jsonb)",
        [user.id, "LICENSE_" + action.toUpperCase(), id, JSON.stringify({ previousStatus: current.status, newStatus: status })],
      );
      await client.query("COMMIT");
      return NextResponse.json({ ok: true, status }, { headers: { "Cache-Control": "no-store" } });
    }

    if (action === "reset_activation") {
      await client.query(
        "UPDATE license_activations SET deactivated_at=NOW() WHERE license_id=$1 AND deactivated_at IS NULL",
        [id],
      );
      await client.query(
        "UPDATE licenses SET installation_id=NULL,fingerprint_hash=NULL,activation_secret_hash=NULL," +
        "activated_at=NULL,last_validated_at=NULL,updated_by=$2,updated_at=NOW() WHERE id=$1",
        [id, user.id],
      );
      await client.query(
        "INSERT INTO platform_audit_log(actor_platform_user_id,action,resource_type,resource_id,details) " +
        "VALUES($1,'LICENSE_ACTIVATION_RESET','licenses',$2,'{}'::jsonb)",
        [user.id, id],
      );
      await client.query("COMMIT");
      return NextResponse.json({ ok: true, message: "Installation binding has been reset. The customer must activate again and accept the current terms." }, { headers: { "Cache-Control": "no-store" } });
    }

    await client.query("ROLLBACK");
    return NextResponse.json({ error: "Unsupported licence action." }, { status: 422 });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("ANERP licence management failed:", error);
    return NextResponse.json({ error: "The licence could not be updated." }, { status: 500 });
  } finally {
    client.release();
  }
}
