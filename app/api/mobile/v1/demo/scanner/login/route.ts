import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { hasDemoPermission } from "@/lib/access-control";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("Mobile scanner authentication is not configured.");
  return value;
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password || password.length > 200) {
    return NextResponse.json({ error: "Enter your evaluation staff email and password." }, { status: 422 });
  }
  let signingSecret: string;
  try { signingSecret = secret(); } catch {
    return NextResponse.json({ error: "Mobile scanner authentication is not configured." }, { status: 503 });
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const throttleKey = createHmac("sha256", signingSecret).update(`${email}|${forwarded}`).digest("hex");
  const attempt = await query<{ attempts: number }>(
    `INSERT INTO public.demo_mobile_scanner_login_attempts(throttle_key,attempts,window_started_at,updated_at)
     VALUES($1,1,NOW(),NOW())
     ON CONFLICT(throttle_key) DO UPDATE SET
       attempts=CASE WHEN public.demo_mobile_scanner_login_attempts.window_started_at < NOW()-INTERVAL '15 minutes' THEN 1 ELSE public.demo_mobile_scanner_login_attempts.attempts+1 END,
       window_started_at=CASE WHEN public.demo_mobile_scanner_login_attempts.window_started_at < NOW()-INTERVAL '15 minutes' THEN NOW() ELSE public.demo_mobile_scanner_login_attempts.window_started_at END,
       updated_at=NOW()
     RETURNING attempts`,
    [throttleKey],
  );
  if ((attempt.rows[0]?.attempts ?? 99) > 8) {
    return NextResponse.json({ error: "Too many sign-in attempts. Try again in 15 minutes." }, { status: 429, headers: { "Retry-After": "900", "Cache-Control": "no-store" } });
  }
  const result = await query<{
    user_id: string; name: string; email: string; password_hash: string;
    role_code: string; company_id: string; company_name: string;
  }>(
    `SELECT u.id::text AS user_id,u.name,u.email,u.password_hash,cu.role_code,
            c.id::text AS company_id,c.name AS company_name
       FROM public.users u
       JOIN public.company_user cu ON cu.user_id=u.id AND cu.is_active=TRUE
       JOIN public.companies c ON c.id=cu.company_id
        AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE AND c.is_active=TRUE
      WHERE lower(u.email)=lower($1) AND u.is_active=TRUE
        AND (cu.access_expires_at IS NULL OR cu.access_expires_at>NOW())
      LIMIT 1`,
    [email],
  );
  const member = result.rows[0];
  if (!member || !verifyPassword(password, member.password_hash)) {
    return NextResponse.json({ error: "Invalid evaluation account credentials." }, { status: 401 });
  }
  await query("DELETE FROM public.demo_mobile_scanner_login_attempts WHERE throttle_key=$1", [throttleKey]);
  if (!hasDemoPermission(member.role_code, "inventory.barcode.manage")) {
    return NextResponse.json({ error: "This evaluation role does not have barcode scanning permission." }, { status: 403 });
  }
  const settings = await query<{ enabled: boolean; accounts: boolean }>(
    `SELECT s.scanner_test_enabled AS enabled,s.test_accounts_enabled AS accounts
       FROM public.demo_scanner_settings s
       JOIN public.companies c ON c.id=s.company_id AND c.slug='kumul-trade-demo' AND c.is_demo=TRUE
      WHERE s.company_id=$1`,
    [member.company_id],
  );
  if (!settings.rows[0]?.enabled || !settings.rows[0]?.accounts) {
    return NextResponse.json({ error: "The evaluation scanner is disabled." }, { status: 403 });
  }
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({
    sub: member.user_id, company: member.company_id, iat: now, exp: now + 6 * 60 * 60,
  })).toString("base64url");
  const accessToken = payload + "." + sign(payload);
  return NextResponse.json({
    access_token: accessToken, token_type: "Bearer", expires_in: 21600,
    user: { id: member.user_id, name: member.name, email: member.email, role: member.role_code, company: member.company_name },
  }, { headers: { "Cache-Control": "no-store" } });
}
