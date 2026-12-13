import { auth } from "@/auth";
import { provisionOvaSandbox } from "@/lib/anerp-sandbox";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.isPortalUser || !session.user.id || !session.user.companyId) {
    return NextResponse.json({ error: "An authenticated customer portal account is required." }, { status: 401 });
  }

  let input: Record<string, unknown>;
  try {
    input = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 });
  }

  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 2 || name.length > 191) {
    return NextResponse.json({ error: "Sandbox display name must be between 2 and 191 characters." }, { status: 422 });
  }
  if (input.graph !== undefined && (
    !input.graph || typeof input.graph !== "object" ||
    !Array.isArray((input.graph as { nodes?: unknown }).nodes) ||
    !Array.isArray((input.graph as { edges?: unknown }).edges)
  )) {
    return NextResponse.json({ error: "The organization graph must contain nodes and edges arrays." }, { status: 422 });
  }

  const ttl = input.ttl_days === undefined ? undefined : Number(input.ttl_days);
  if (ttl !== undefined && (!Number.isInteger(ttl) || ttl < 1 || ttl > 30)) {
    return NextResponse.json({ error: "Sandbox duration must be between 1 and 30 days." }, { status: 422 });
  }

  const result = await provisionOvaSandbox(
    {
      name,
      ...(typeof input.slug === "string" ? { slug: input.slug } : {}),
      ...(ttl === undefined ? {} : { ttl_days: ttl }),
      ...(typeof input.admin_name === "string" ? { admin_name: input.admin_name } : {}),
      ...(input.graph ? { graph: input.graph as { nodes: unknown[]; edges: unknown[] } } : {}),
    },
    \`portal:\${session.user.id}\`,
    session.user.companyId,
  );

  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "no-store" } });
}
