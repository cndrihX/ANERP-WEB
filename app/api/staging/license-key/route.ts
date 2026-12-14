import { createHash, createPrivateKey, createPublicKey, createSign, createVerify } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STAGING_BRANCH = "feat/sandbox-session-lifecycle";
const STAGING_KEY_ID = "anerp-license-staging-v1";
const EXPECTED_PUBLIC_KEY_SHA256_DER = "70630a718ca9c3ed3428b3430ee3d7382f57081cf93aaa24fa95f622695e607c";

export async function GET() {
  // This endpoint exists only as a staging acceptance diagnostic. It must not
  // disclose private material and must never run on Production or another branch.
  if (
    process.env.VERCEL_ENV !== "preview" ||
    process.env.VERCEL_GIT_COMMIT_REF !== STAGING_BRANCH ||
    process.env.ANERP_LICENSE_KEY_ID !== STAGING_KEY_ID
  ) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const encodedPrivateKey = process.env.ANERP_LICENSE_PRIVATE_KEY || "";
    const decodedPrivateKey = encodedPrivateKey.startsWith("base64:")
      ? Buffer.from(encodedPrivateKey.slice("base64:".length), "base64").toString("utf8")
      : encodedPrivateKey;
    const privatePem = decodedPrivateKey.replace(/\\n/g, "\n");
    if (!privatePem) throw new Error("Signing key is not configured.");

    const privateKey = createPrivateKey(privatePem);
    const publicKey = createPublicKey(privateKey);
    const publicDer = publicKey.export({ type: "spki", format: "der" });
    const fingerprint = createHash("sha256").update(publicDer).digest("hex");

    const challenge = "ANERP staging entitlement key-pair self-test v1";
    const signer = createSign("RSA-SHA256");
    signer.update(challenge);
    signer.end();
    const signature = signer.sign(privateKey);

    const verifier = createVerify("RSA-SHA256");
    verifier.update(challenge);
    verifier.end();
    const challengeVerified = verifier.verify(publicKey, signature);

    const hashSecretReady = (process.env.ANERP_LICENSE_HASH_SECRET || "").length >= 32;
    const licenseEncryptionReady = /^[0-9a-f]{64}$/i.test(process.env.ANERP_LICENSE_ENCRYPTION_KEY || "");
    const receiptEncryptionReady = /^[0-9a-f]{64}$/i.test(process.env.ANERP_RECEIPT_ENCRYPTION_KEY || "");
    const fingerprintMatchesExpected = fingerprint === EXPECTED_PUBLIC_KEY_SHA256_DER;
    const ok = challengeVerified && fingerprintMatchesExpected && hashSecretReady && licenseEncryptionReady && receiptEncryptionReady;

    return NextResponse.json({
      ok,
      environment: "preview",
      branch: STAGING_BRANCH,
      keyId: STAGING_KEY_ID,
      rsaModulusBits: privateKey.asymmetricKeyDetails?.modulusLength ?? null,
      publicKeyFingerprintSha256Der: fingerprint,
      fingerprintMatchesExpected,
      challengeVerified,
      checks: {
        licenseHashSecretConfigured: hashSecretReady,
        licenseEncryptionKeyFormatValid: licenseEncryptionReady,
        receiptEncryptionKeyFormatValid: receiptEncryptionReady,
      },
    }, {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({
      ok: false,
      environment: "preview",
      branch: STAGING_BRANCH,
      keyId: STAGING_KEY_ID,
      error: "Staging signing key is unavailable or invalid.",
    }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
