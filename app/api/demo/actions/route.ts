import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import type { Session } from "next-auth";
import { getDemoActionPermission, getDemoModule, getDemoSubmodule, hasDemoPermission, isDemoReadOnlyRole } from "@/lib/access-control";
import { query } from "@/lib/db";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

function sessionScope(session: Session | null) {
  if (!session?.user?.isDemo || !session.user.companyId || !session.user.id) return null;
  const companyId = Number(session.user.companyId);
  const actorId = Number(session.user.id);
  if (!Number.isSafeInteger(companyId) || !Number.isSafeInteger(actorId)) return null;
  return { companyId, actorId, roleCode: session.user.roleCode || "employee" };
}

function permittedSubmodule(roleCode: string, moduleKey: string, submoduleKey: string) {
  const submodule = getDemoSubmodule(moduleKey, submoduleKey);
  return Boolean(submodule && submodule.viewPermissions.every((permission) => hasDemoPermission(roleCode, permission)));
}

const ACTION_SUBMODULES: Record<string, string[]> = {
  finance: ["overview", "journals", "bills", "invoices", "payments", "receipts"],
  payroll: ["runs"],
  sales: ["orders", "pos"],
  procurement: ["orders", "matching"],
  hr: ["people", "leave"],
  inventory: ["products", "counts", "transfers", "movements"],
  merchandising: ["campaigns"],
};

export async function GET(request: NextRequest) {
  const session = await auth();
  const scope = sessionScope(session);
  if (!scope) return NextResponse.json({ error: "Sign in with an evaluation staff account." }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const moduleKey = params.get("module") || "";
  const submoduleKey = params.get("submodule") || "";
  if (!getDemoModule(moduleKey) || !(ACTION_SUBMODULES[moduleKey] || []).includes(submoduleKey)
      || !permittedSubmodule(scope.roleCode, moduleKey, submoduleKey)) {
    return NextResponse.json({ error: "This evaluation workflow is not included in your role." }, { status: 403 });
  }

  const result = await query<{
    id: string; reference: string; title: string; status: string;
    module_key: string; submodule_key: string; created_by_name: string; is_creator: boolean; updated_at: string;
  }>(
    `SELECT r.id::text,r.reference,r.title,r.status,r.module_key,r.submodule_key,
            u.name AS created_by_name,r.created_by=$3 AS is_creator,r.updated_at::text
       FROM public.demo_action_records r
       JOIN public.companies c ON c.id=r.company_id AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE
       JOIN public.users u ON u.id=r.created_by
      WHERE r.company_id=$1 AND r.module_key=$2
      ORDER BY r.updated_at DESC,r.id DESC LIMIT 60`,
    [scope.companyId, moduleKey, scope.actorId],
  );
  return NextResponse.json({ records: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const scope = sessionScope(session);
  if (!scope) return NextResponse.json({ error: "Sign in with an evaluation staff account." }, { status: 401 });
  if (isDemoReadOnlyRole(scope.roleCode)) {
    return NextResponse.json({ error: "The test company administrator account is read-only." }, { status: 403 });
  }

  const value = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return NextResponse.json({ error: "Invalid evaluation workflow request." }, { status: 400 });
  }
  const body = value as Record<string, unknown>;
  const moduleKey = typeof body.module === "string" ? body.module : "";
  const submoduleKey = typeof body.submodule === "string" ? body.submodule : "";
  const action = typeof body.action === "string" ? body.action : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const recordId = body.recordId === undefined || body.recordId === null ? null : Number(body.recordId);

  if (!getDemoModule(moduleKey) || !(ACTION_SUBMODULES[moduleKey] || []).includes(submoduleKey)
      || !permittedSubmodule(scope.roleCode, moduleKey, submoduleKey)) {
    return NextResponse.json({ error: "This test-company module or submodule is not assigned to your role." }, { status: 403 });
  }

  const permission = getDemoActionPermission(moduleKey, action, submoduleKey);
  if (!permission || !hasDemoPermission(scope.roleCode, permission)) {
    return NextResponse.json({ error: "Your assigned evaluation role does not grant this action." }, { status: 403 });
  }
  if (action === "create" && (title.length < 3 || title.length > 180)) {
    return NextResponse.json({ error: "Enter a title between 3 and 180 characters." }, { status: 422 });
  }
  if (action !== "create" && (!Number.isSafeInteger(recordId) || Number(recordId) < 1)) {
    return NextResponse.json({ error: "Select a valid evaluation record." }, { status: 422 });
  }

  try {
    const result = moduleKey === "merchandising"
      ? await query<{
          id: string; reference: string; title: string; status: string;
          module_key: string; submodule_key: string; updated_at: string;
        }>(
          `SELECT * FROM public.anerp_demo_merchandising_action($1,$2,$3,$4,$5,$6,$7::jsonb)`,
          [scope.companyId, scope.actorId, submoduleKey, action, recordId, title || null, JSON.stringify(note ? { note } : {})],
        )
      : await query<{
          id: string; reference: string; title: string; status: string;
          module_key: string; submodule_key: string; updated_at: string;
        }>(
          `SELECT * FROM public.anerp_demo_record_action($1,$2,$3,$4,$5,$6,$7,$8::jsonb)`,
          [scope.companyId, scope.actorId, moduleKey, submoduleKey, action, recordId, title || null, JSON.stringify(note ? { note } : {})],
        );
    return NextResponse.json({ record: result.rows[0] }, { status: action === "create" ? 201 : 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The evaluation action was rejected.";
    const accessDenied = /permission|does not grant|assigned evaluation role|read-only|test-company|test company|different evaluation module|active test-company|own evaluation record/i.test(message);
    const invalid = /status|title|select|invalid/i.test(message);
    return NextResponse.json(
      { error: accessDenied || invalid ? message : "The evaluation action could not be completed." },
      { status: accessDenied ? 403 : invalid ? 422 : 500 },
    );
  }
}
