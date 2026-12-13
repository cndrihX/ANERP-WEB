import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { db, query } from "@/lib/db";
import { getPortalUser } from "@/lib/platform-auth";

export const dynamic = "force-dynamic";

function canonicalJson(value: any): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map((key) => JSON.stringify(key) + ":" + canonicalJson(value[key])).join(",") + "}";
  return JSON.stringify(value);
}

function validGraph(graph: any): boolean {
  if (!graph || typeof graph !== "object" || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges) || graph.nodes.length < 1 || graph.nodes.length > 250 || graph.edges.length > 500) return false;
  const ids = new Set<string>();
  let roots = 0;
  for (const node of graph.nodes) {
    if (!node || typeof node.id !== "string" || !node.id.trim() || ids.has(node.id) || typeof node.type !== "string") return false;
    ids.add(node.id);
    if (node.type === "company") roots++;
  }
  if (roots !== 1) return false;
  const allowed = new Set(["CONTAINS","REPORTS_TO","ESCALATES_TO","APPROVAL_ROUTE","TRANSFER_ROUTE","ASSIGNED_TO"]);
  return graph.edges.every((edge: any) => edge && allowed.has(edge.type) && ids.has(edge.source) && ids.has(edge.target) && edge.source !== edge.target);
}

export async function GET() {
  const user = await getPortalUser();
  if (!user) return NextResponse.json({ error: "Sign in to your company portal." }, { status: 401 });
  if (!user || !["company_admin","billing"].includes(user.roleCode)) return NextResponse.json({ error: "Company billing access is required." }, { status: 403 });
  const result = await query(
    `SELECT id::text,proposal_number,blueprint_code,industry,company_size,status,
            max_users,branch_count,warehouse_count,term_months,subtotal::text,gst_amount::text,
            total_amount::text,currency,payment_status,payment_provider,payment_reference,
            review_notes,created_at,paid_at,artifacts_issued_at
       FROM commercial_blueprint_proposals WHERE company_id=$1
      ORDER BY created_at DESC LIMIT 100`,
    [user.companyId],
  );
  return NextResponse.json({ proposals: result.rows }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const user = await getPortalUser();
  if (!user || !["company_admin","billing"].includes(user.roleCode)) return NextResponse.json({ error: "Company administrator or billing access is required." }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid commercial proposal." }, { status: 400 });
  const blueprint = body.blueprint;
  const graph = body.graph;
  const modules = Array.isArray(body.modules) ? [...new Set(body.modules.filter((v: unknown): v is string => typeof v === "string" && /^[a-z0-9_-]{2,60}$/i.test(v)))] : [];
  const maxUsers = Number(body.maxUsers ?? 1);
  const branchCount = Number(body.branchCount ?? 1);
  const warehouseCount = Number(body.warehouseCount ?? 1);
  const termMonths = Number(body.termMonths ?? 12);
  const blueprintVersion = Number(blueprint?.version ?? 1);
  if (!blueprint || typeof blueprint !== "object" ||
      typeof blueprint.blueprint_code !== "string" || !/^[A-Z0-9_]{3,80}$/.test(blueprint.blueprint_code) ||
      !["technology","mining","healthcare","retail","distribution","manufacturing","media","law","government","blank_canvas"].includes(blueprint.industry) ||
      !["small","medium","large"].includes(blueprint.company_size) ||
      blueprint.schema_version !== "1.0" || blueprint.country !== "PG" ||
      !Number.isSafeInteger(blueprintVersion) || blueprintVersion < 1 || blueprintVersion > 10000 ||
      !blueprint.organization || canonicalJson(blueprint.organization) !== canonicalJson(graph) ||
      !validGraph(graph) || ![maxUsers,branchCount,warehouseCount,termMonths].every(Number.isSafeInteger) ||
      maxUsers < 1 || maxUsers > 100000 || branchCount < 1 || branchCount > 10000 ||
      warehouseCount < 0 || warehouseCount > 10000 || termMonths < 1 || termMonths > 60 ||
      modules.length > 100) {
    return NextResponse.json({ error: "The blueprint, organization graph or licence quantities are invalid." }, { status: 422 });
  }
  let apiBase = process.env.ANERP_LICENSE_URL || "https://anerp-preview.vercel.app";
  while (apiBase.endsWith("/")) apiBase = apiBase.slice(0, -1);
  try {
    const validationResponse = await fetch(apiBase + "/api/v1/blueprints/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ blueprint }),
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
    const validation = await validationResponse.json().catch(() => null);
    if (!validationResponse.ok || validation?.valid !== true) {
      const details = Array.isArray(validation?.errors) ? validation.errors.map((item: any) => item.message).filter(Boolean).join(" ") : "";
      return NextResponse.json({ error: details || "ANERP rejected the edited PNG blueprint. Review the organization graph and try again." }, { status: validationResponse.status === 422 ? 422 : 502 });
    }
  } catch (error) {
    console.error("ANERP blueprint validation service unavailable:", error);
    return NextResponse.json({ error: "ANERP's blueprint validation service is unavailable. The proposal was not submitted." }, { status: 502 });
  }
  const id = randomUUID();
  const proposalNumber = "ANERP-PROP-" + new Date().toISOString().slice(0,10).replaceAll("-","") + "-" + id.slice(0,8).toUpperCase();
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const company = await client.query("SELECT status FROM platform_companies WHERE id=$1 FOR UPDATE", [user.companyId]);
    if (!company.rows[0] || company.rows[0].status !== "active") {
      await client.query("ROLLBACK");
      return NextResponse.json({ error: "Your company account is not active." }, { status: 403 });
    }
    const result = await client.query(
      `INSERT INTO commercial_blueprint_proposals
        (id,proposal_number,company_id,submitted_by_portal_user,blueprint_code,blueprint_version,
         industry,company_size,blueprint_snapshot,graph_snapshot,enabled_modules,max_users,
         branch_count,warehouse_count,term_months,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12,$13,$14,$15,'submitted')
       RETURNING id::text,proposal_number,status,created_at`,
      [id,proposalNumber,user.companyId,user.id,blueprint.blueprint_code,blueprintVersion,
       blueprint.industry,blueprint.company_size,JSON.stringify(blueprint),JSON.stringify(graph),
       JSON.stringify(modules),maxUsers,branchCount,warehouseCount,termMonths],
    );
    await client.query(
      `INSERT INTO platform_audit_log(actor_portal_user_id,action,resource_type,resource_id,details)
       VALUES($1,'COMMERCIAL_BLUEPRINT_PROPOSAL_SUBMITTED','commercial_blueprint_proposals',$2,$3::jsonb)`,
      [user.id,id,JSON.stringify({ companyId:user.companyId, blueprintCode:blueprint.blueprint_code, modules, maxUsers, branchCount, warehouseCount })],
    );
    await client.query("COMMIT");
    return NextResponse.json({ ok: true, proposal: result.rows[0] }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("Commercial blueprint proposal submission failed:", error);
    return NextResponse.json({ error: "The commercial proposal could not be submitted." }, { status: 500 });
  } finally { client.release(); }
}
