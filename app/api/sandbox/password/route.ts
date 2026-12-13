import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Cross-origin password changes are not allowed." }, { status: 403 });
  }

  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET });
  if (token?.userType !== "sandbox") {
    return NextResponse.json({ error: "An active sandbox session is required." }, { status: 401 });
  }

  const accessToken = String(token.sandboxAccessToken || "");
  const apiUrl = String(token.sandboxApiUrl || "").replace(/\/+$/, "");
  if (!accessToken || !apiUrl) {
    return NextResponse.json({ error: "The sandbox session is incomplete." }, { status: 401 });
  }

  let input: { password?: unknown; password_confirmation?: unknown };
  try { input = await request.json(); } catch {
    return NextResponse.json({ error: "A valid JSON request is required." }, { status: 400 });
  }
  const password = typeof input.password === "string" ? input.password : "";
  const confirmation = typeof input.password_confirmation === "string" ? input.password_confirmation : "";
  if (password.length < 12 || password !== confirmation) {
    return NextResponse.json({ error: "Use at least 12 characters and make both password fields match." }, { status: 422 });
  }

  try {
    const response = await fetch(\`\${apiUrl}/api/v1/sandbox/password\`, {
      method: "POST",
      headers: {
        Authorization: \`Bearer \${accessToken}\`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ password, password_confirmation: confirmation }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const body = await response.json().catch(() => ({}));
    return NextResponse.json(body, { status: response.status, headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not reach ANERP to update the preview password." }, { status: 502 });
  }
}
