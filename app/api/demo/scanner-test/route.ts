import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import type { Session } from "next-auth";
import { hasDemoPermission } from "@/lib/access-control";
import { query } from "@/lib/db";
import { randomBytes } from "node:crypto";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

function scopeOf(session: Session | null) {
  if (!session?.user?.isDemo || !session.user.companyId || !session.user.id) return null;
  const companyId = Number(session.user.companyId);
  const actorId = Number(session.user.id);
  if (!Number.isSafeInteger(companyId) || !Number.isSafeInteger(actorId)) return null;
  return { companyId, actorId, roleCode: session.user.roleCode || "employee" };
}

async function enabled(companyId: number) {
  const result = await query<{ enabled: boolean; accounts: boolean }>(
    `SELECT s.scanner_test_enabled AS enabled,s.test_accounts_enabled AS accounts
       FROM public.demo_scanner_settings s
       JOIN public.companies c ON c.id=s.company_id AND c.is_demo=TRUE AND c.slug='kumul-trade-demo'
      WHERE s.company_id=$1`,
    [companyId],
  );
  return result.rows[0] ?? null;
}

export async function GET() {
  const scope = scopeOf(await auth());
  if (!scope) return NextResponse.json({ error: "Sign in with an evaluation staff account." }, { status: 401 });
  if (!hasDemoPermission(scope.roleCode, "inventory.view")) {
    return NextResponse.json({ error: "Your role cannot view inventory scanning." }, { status: 403 });
  }
  const settings = await enabled(scope.companyId);
  if (!settings?.enabled) return NextResponse.json({ enabled: false, error: "The scanner test environment is disabled." }, { status: 403 });
  const [items, sessions] = await Promise.all([
    query(`SELECT id::text,sku,name,barcode,symbology,expected_quantity::text,unit
             FROM public.demo_scanner_test_items WHERE company_id=$1 ORDER BY sku`, [scope.companyId]),
    query(`SELECT id::text,reference,warehouse_label,status,created_at::text,closed_at::text
             FROM public.demo_scanner_test_sessions WHERE company_id=$1
            ORDER BY created_at DESC LIMIT 20`, [scope.companyId]),
  ]);
  return NextResponse.json({ enabled: true, testAccountsEnabled: settings.accounts, items: items.rows, sessions: sessions.rows },
    { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const scope = scopeOf(await auth());
  if (!scope) return NextResponse.json({ error: "Sign in with an evaluation staff account." }, { status: 401 });
  if (!hasDemoPermission(scope.roleCode, "inventory.barcode.manage")) {
    return NextResponse.json({ error: "Your role does not grant barcode scanning or stocktake test access." }, { status: 403 });
  }
  const settings = await enabled(scope.companyId);
  if (!settings?.enabled || !settings.accounts) {
    return NextResponse.json({ error: "The scanner test environment or test accounts are disabled." }, { status: 403 });
  }
  const value = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return NextResponse.json({ error: "Invalid scanner request." }, { status: 400 });
  }
  const body = value as Record<string, unknown>;
  const action = typeof body.action === "string" ? body.action : "";
  if (action === "start") {
    const reference = `SCAN-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${randomBytes(3).toString("hex").toUpperCase()}`;
    const created = await query<{ id: string; reference: string }>(
      `INSERT INTO public.demo_scanner_test_sessions(company_id,reference,created_by)
       SELECT $1,$2,$3 FROM public.companies c
        WHERE c.id=$1 AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
       RETURNING id::text,reference`,
      [scope.companyId, reference, scope.actorId],
    );
    if (!created.rows[0]) return NextResponse.json({ error: "The isolated evaluation company is unavailable." }, { status: 404 });
    return NextResponse.json({ session: created.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  const sessionId = Number(body.sessionId);
  if (!Number.isSafeInteger(sessionId) || sessionId < 1) {
    return NextResponse.json({ error: "A valid scanner test session is required." }, { status: 422 });
  }
  if (action === "close") {
    const closed = await query(
      `UPDATE public.demo_scanner_test_sessions SET status='closed',closed_at=NOW()
        WHERE id=$1 AND company_id=$2 AND status='open' RETURNING id::text,reference,status`,
      [sessionId, scope.companyId],
    );
    if (!closed.rows[0]) return NextResponse.json({ error: "Open scanner test session not found." }, { status: 404 });
    return NextResponse.json({ session: closed.rows[0] });
  }
  if (action === "scan") {
    const barcode = typeof body.barcode === "string" ? body.barcode.trim().slice(0,120) : "";
    const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
    if (!barcode || !Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) {
      return NextResponse.json({ error: "Enter a valid barcode and quantity greater than zero." }, { status: 422 });
    }
    const scan = await query(
      `INSERT INTO public.demo_scanner_test_scans(company_id,session_id,item_id,barcode,quantity,scanned_by)
       SELECT $1,s.id,i.id,i.barcode,$5,$4
         FROM public.demo_scanner_test_sessions s
         JOIN public.demo_scanner_test_items i ON i.company_id=s.company_id AND i.barcode=$3
        WHERE s.id=$2 AND s.company_id=$1 AND s.status='open'
       RETURNING id::text,barcode,quantity::text,scanned_at::text`,
      [scope.companyId, sessionId, barcode, scope.actorId, quantity],
    );
    if (!scan.rows[0]) return NextResponse.json({ error: "Barcode not found in the test catalogue or session is not open." }, { status: 404 });
    return NextResponse.json({ scan: scan.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ error: "Supported actions are start, scan and close." }, { status: 422 });
}
