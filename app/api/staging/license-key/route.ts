import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STAGING_BRANCH = "feat/sandbox-session-lifecycle";
const STAGING_KEY_ID = "anerp-license-staging-v1";

export async function GET() {
  if (
    process.env.VERCEL_ENV !== "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF !== STAGING_BRANCH ||
    process.env.ANERP_LICENSE_KEY_ID !== STAGING_KEY_ID
  ) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const stored = await query<{ value: { keyId?: string; algorithm?: string; publicKeyPem?: string; fingerprintSha256Der?: string } }>(
      "SELECT value FROM platform_settings WHERE key=$1 LIMIT 1",
      ["staging_entitlement_signing_key"],
    );
    const record = stored.rows[0]?.value;
    if (!record || record.keyId !== STAGING_KEY_ID || record.algorithm !== "RSA-3072" || !record.publicKeyPem) {
      return NextResponse.json({ ok: false, error: "Staging public key has not been initialized." }, {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      });
    }

    const der = Buffer.from(
      record.publicKeyPem.replace(/-----BEGIN PUBLIC KEY-----|-----END PUBLIC KEY-----|\s/g, ""),
      "base64",
    );
    const fingerprint = createHash("sha256").update(der).digest("hex");
    const valid = fingerprint === record.fingerprintSha256Der;

    return NextResponse.json({
      ok: valid,
      environment: "preview",
      branch: STAGING_BRANCH,
      keyId: STAGING_KEY_ID,
      algorithm: record.algorithm,
      publicKeyPem: record.publicKeyPem,
      publicKeyFingerprintSha256Der: fingerprint,
      fingerprintMatchesRecord: valid,
    }, {
      status: valid ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Staging key diagnostics unavailable." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
