import { NextRequest, NextResponse } from "next/server";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { query } from "@/lib/db";
import { hasDemoPermission } from "@/lib/access-control";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

type Scope = { actorId: number; companyId: number; roleCode: string };

async function scopeFrom(request: NextRequest): Promise<Scope | null> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
  const [payload, signature] = token.split(".");
  if (!payload || !signature || !process.env.AUTH_SECRET || process.env.AUTH_SECRET.length < 32) return null;
  const expected = createHmac("sha256", process.env.AUTH_SECRET).update(payload).digest("base64url");
  const a = Buffer.from(signature); const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  let claims: { sub?: string; company?: string; exp?: number };
  try { claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")); } catch { return null; }
  if (!claims.sub || !claims.company || !claims.exp || claims.exp <= Math.floor(Date.now() / 1000)) return null;
  const member = await query<{ role_code: string }>(
    `SELECT cu.role_code
       FROM public.company_user cu
       JOIN public.users u ON u.id=cu.user_id AND u.is_active=TRUE
       JOIN public.companies c ON c.id=cu.company_id AND c.is_active=TRUE
        AND c.is_demo=TRUE AND c.slug='kumul-trade-demo'
      WHERE cu.user_id=$1 AND cu.company_id=$2 AND cu.is_active=TRUE
        AND (cu.access_expires_at IS NULL OR cu.access_expires_at>NOW())
      LIMIT 1`,
    [claims.sub, claims.company],
  );
  if (!member.rows[0] || !hasDemoPermission(member.rows[0].role_code, "inventory.barcode.manage")) return null;
  return { actorId: Number(claims.sub), companyId: Number(claims.company), roleCode: member.rows[0].role_code };
}

async function scannerEnabled(companyId: number) {
  const result = await query<{ enabled: boolean; accounts: boolean }>(
    `SELECT scanner_test_enabled AS enabled,test_accounts_enabled AS accounts
       FROM public.demo_scanner_settings WHERE company_id=$1`, [companyId]);
  return Boolean(result.rows[0]?.enabled && result.rows[0]?.accounts);
}

export async function GET(request: NextRequest) {
  const scope = await scopeFrom(request);
  if (!scope) return NextResponse.json({ error: "Valid evaluation scanner login required." }, { status: 401 });
  if (!await scannerEnabled(scope.companyId)) return NextResponse.json({ error: "Evaluation scanner is disabled." }, { status: 403 });
  const [items, sessions] = await Promise.all([
    query(`SELECT id::text,sku,name,barcode,symbology,expected_quantity::text,unit
             FROM public.demo_scanner_test_items WHERE company_id=$1 ORDER BY sku`, [scope.companyId]),
    query(`SELECT id::text,reference,warehouse_label,status,created_at::text,closed_at::text
             FROM public.demo_scanner_test_sessions WHERE company_id=$1 ORDER BY created_at DESC LIMIT 20`, [scope.companyId]),
  ]);
  return NextResponse.json({ enabled: true, items: items.rows, sessions: sessions.rows },
    { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const scope = await scopeFrom(request);
  if (!scope) return NextResponse.json({ error: "Valid evaluation scanner login required." }, { status: 401 });
  if (!await scannerEnabled(scope.companyId)) return NextResponse.json({ error: "Evaluation scanner is disabled." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Invalid scanner request." }, { status: 400 });
  const action = typeof body.action === "string" ? body.action : "";
  if (action === "start") {
    const reference = `MOB-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${randomUUID().slice(0,8).toUpperCase()}`;
    const created = await query<{ id: string; reference: string }>(
      `INSERT INTO public.demo_scanner_test_sessions(company_id,reference,created_by)
       SELECT $1,$2,$3 FROM public.companies c
        WHERE c.id=$1 AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
       RETURNING id::text,reference`, [scope.companyId, reference, scope.actorId]);
    if (!created.rows[0]) return NextResponse.json({ error: "Evaluation tenant unavailable." }, { status: 404 });
    return NextResponse.json({ session: created.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  const sessionId = Number(body.sessionId);
  if (!Number.isSafeInteger(sessionId) || sessionId < 1) return NextResponse.json({ error: "A valid test session is required." }, { status: 422 });
  if (action === "close") {
    const closed = await query(
      `UPDATE public.demo_scanner_test_sessions SET status='closed',closed_at=NOW()
        WHERE id=$1 AND company_id=$2 AND created_by=$3 AND status='open'
        RETURNING id::text,reference,status`, [sessionId, scope.companyId, scope.actorId]);
    if (!closed.rows[0]) return NextResponse.json({ error: "Open session not found." }, { status: 404 });
    return NextResponse.json({ session: closed.rows[0] });
  }
  if (action === "scan") {
    const barcode = typeof body.barcode === "string" ? body.barcode.trim().slice(0,120) : "";
    const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
    const key = typeof body.idempotencyKey === "string" ? body.idempotencyKey.slice(0,120) : "";
    if (!barcode || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000 || key.length < 12) {
      return NextResponse.json({ error: "Valid barcode, quantity and idempotency key are required." }, { status: 422 });
    }
    const existing = await query(
      `SELECT id::text,barcode,quantity::text,scanned_at::text FROM public.demo_scanner_test_scans
        WHERE company_id=$1 AND scanned_by=$2 AND idempotency_key=$3 LIMIT 1`,
      [scope.companyId, scope.actorId, key]);
    if (existing.rows[0]) return NextResponse.json({ scan: existing.rows[0], duplicate: true }, { headers: { "Cache-Control": "no-store" } });
    const scan = await query(
      `INSERT INTO public.demo_scanner_test_scans(company_id,session_id,item_id,barcode,quantity,scanned_by,idempotency_key)
       SELECT $1,s.id,i.id,i.barcode,$5,$4,$6
         FROM public.demo_scanner_test_sessions s
         JOIN public.demo_scanner_test_items i ON i.company_id=s.company_id AND i.barcode=$3
        WHERE s.id=$2 AND s.company_id=$1 AND s.created_by=$4 AND s.status='open'
       ON CONFLICT (company_id,scanned_by,idempotency_key) WHERE idempotency_key IS NOT NULL DO NOTHING
       RETURNING id::text,barcode,quantity::text,scanned_at::text`,
      [scope.companyId, sessionId, barcode, scope.actorId, quantity, key]);
    if (!scan.rows[0]) {
      const duplicate = await query(
        `SELECT id::text,barcode,quantity::text,scanned_at::text
           FROM public.demo_scanner_test_scans
          WHERE company_id=$1 AND scanned_by=$2 AND idempotency_key=$3 LIMIT 1`,
        [scope.companyId, scope.actorId, key]);
      if (duplicate.rows[0]) {
        return NextResponse.json({ scan: duplicate.rows[0], duplicate: true }, { headers: { "Cache-Control": "no-store" } });
      }
      return NextResponse.json({ error: "Barcode not found or session closed." }, { status: 404 });
    }
    return NextResponse.json({ scan: scan.rows[0], duplicate: false }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ error: "Supported actions are start, scan and close." }, { status: 422 });
}
