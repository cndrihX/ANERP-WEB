import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { db, query } from "@/lib/db";
import { hashServerValue, newActivationSecret, safeHashEquals } from "@/lib/platform-crypto";
import { signLicenseEntitlement, type LicenseRow } from "@/lib/licensing";
import { getOvaControlPolicy } from "@/lib/ova-control-policy";
import { getPlatformRuntimeSettings } from "@/lib/platform-settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const REQUIRED_TERMS = ["ova-eula", "service-terms", "privacy-policy"];
const TERMS_VERSION = "2026-12-15";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function response(status: number, body: Record<string, unknown>) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Register a signed commercial OVA on first boot.
 *
 * The signed artefacts are a proof that the installer possesses the exact
 * paid deliverables issued by ANERP. The installation identity and secret
 * then become centrally bound so later suspend/revoke/renew actions reach
 * commercial-artifact installations through the ordinary validation path.
 */
export async function POST(request: NextRequest) {
  const length = Number(request.headers.get("content-length") || "0");
  if (length > 12_000) return response(413, { ok: false, error: "Commercial registration request is too large." });
  const bodyValue = await request.json().catch(() => null);
  if (!bodyValue || typeof bodyValue !== "object") return response(400, { ok: false, error: "Invalid commercial registration request." });
  const body = bodyValue as Record<string, unknown>;

  const licenseId = typeof body.licenseId === "string" ? body.licenseId : "";
  const installationId = typeof body.installationId === "string" ? body.installationId : "";
  const fingerprint = typeof body.fingerprint === "string" ? body.fingerprint.trim() : "";
  const activationSecret = typeof body.activationSecret === "string" ? body.activationSecret : "";
  const licenseArtifactSignature = typeof body.licenseArtifactSignature === "string" ? body.licenseArtifactSignature : "";
  const manifestSignature = typeof body.manifestSignature === "string" ? body.manifestSignature : "";
  const acceptedBy = typeof body.acceptedBy === "string" ? body.acceptedBy.trim().slice(0, 160) : "";
  const termsVersion = typeof body.termsVersion === "string" ? body.termsVersion : "";
  const acceptedDocuments = Array.isArray(body.acceptedDocuments)
    ? body.acceptedDocuments.filter((item): item is string => typeof item === "string")
    : [];
  const serverVersion = typeof body.serverVersion === "string" ? body.serverVersion.trim().slice(0, 60) : null;

  if (!UUID.test(licenseId) || !UUID.test(installationId) ||
      fingerprint.length < 32 || fingerprint.length > 512 ||
      activationSecret.length < 40 || activationSecret.length > 200 ||
      licenseArtifactSignature.length < 200 || licenseArtifactSignature.length > 2048 ||
      manifestSignature.length < 200 || manifestSignature.length > 2048 ||
      acceptedBy.length < 2 || termsVersion !== TERMS_VERSION ||
      acceptedDocuments.length !== REQUIRED_TERMS.length) {
    return response(400, { ok: false, error: "Provide valid signed artefact proofs, installation credentials and all current legal acceptances." });
  }

  const acceptedMap = new Map(acceptedDocuments.map((item) => {
    const separator = item.indexOf(":");
    return [item.slice(0, separator), separator >= 0 ? item.slice(separator + 1) : ""];
  }));
  if (acceptedMap.size !== REQUIRED_TERMS.length || REQUIRED_TERMS.some((code) => !acceptedMap.get(code))) {
    return response(422, { ok: false, error: "Accept the current EULA, Subscription and Service Terms, and Privacy Policy before commercial installation." });
  }

  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const ipHash = hashServerValue("activation-ip", forwarded);
  const client = await db.connect();
  try {
    await client.query("BEGIN");

    const attemptCount = await client.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total FROM license_activation_attempts
        WHERE ip_hash=$1 AND created_at > NOW() - INTERVAL '10 minutes'`,
      [ipHash],
    );
    if ((attemptCount.rows[0]?.total || 0) >= 15) {
      await client.query("ROLLBACK");
      return response(429, { ok: false, error: "Too many commercial registration attempts. Please wait before retrying." });
    }
    const attempt = await client.query(
      "INSERT INTO license_activation_attempts (ip_hash,succeeded) VALUES ($1,FALSE) RETURNING id",
      [ipHash],
    );

    const documentsResult = await client.query<{ code: string; version: string }>(
      `SELECT DISTINCT ON (code) code,version
         FROM terms_documents WHERE published=TRUE
        ORDER BY code,published_at DESC`,
    );
    const currentTerms = new Map(documentsResult.rows.map((document) => [document.code, document.version]));
    const missing = REQUIRED_TERMS.filter((code) => !currentTerms.has(code) || acceptedMap.get(code) !== currentTerms.get(code));
    if (missing.length) {
      await client.query("COMMIT");
      return response(422, { ok: false, error: "The accepted documents are not the current published versions.", missing });
    }

    const found = await client.query<LicenseRow & {
      activation_secret_hash: string | null;
      proposal_id: string;
      proposal_status: string;
      payment_status: string;
      license_artifact: Record<string, unknown> | null;
      blueprint_manifest: Record<string, unknown> | null;
    }>(
      `SELECT l.id::text,l.company_id::text,pc.display_name AS company_name,pc.status AS company_status,
              l.plan_code,lp.name AS plan_name,lp.duration_months,l.status,l.starts_at,l.expires_at,
              l.installation_id::text,l.fingerprint_hash,l.activation_secret_hash,l.metadata,
              p.id::text AS proposal_id,p.status AS proposal_status,p.payment_status,
              p.license_artifact,p.blueprint_manifest
         FROM licenses l
         JOIN platform_companies pc ON pc.id=l.company_id
         JOIN license_plans lp ON lp.code=l.plan_code AND lp.active=TRUE
         JOIN commercial_blueprint_proposals p ON p.license_id=l.id AND p.company_id=l.company_id
        WHERE l.id=$1 AND l.branch_id IS NULL
        ORDER BY p.created_at DESC
        LIMIT 1
        FOR UPDATE OF l,p`,
      [licenseId],
    );
    const license = found.rows[0];
    if (!license) {
      await client.query("COMMIT");
      return response(404, { ok: false, error: "A paid commercial licence with signed deliverables was not found." });
    }

    const storedLicense = license.license_artifact as Record<string, unknown> | null;
    const storedManifest = license.blueprint_manifest as Record<string, unknown> | null;
    const storedLicensePayload = storedLicense?.payload as Record<string, unknown> | undefined;
    const storedManifestPayload = storedManifest?.payload as Record<string, unknown> | undefined;
    if (license.proposal_status !== "paid" || license.payment_status !== "paid" ||
        storedLicense?.signature !== licenseArtifactSignature ||
        storedManifest?.signature !== manifestSignature ||
        storedLicensePayload?.licenseId !== licenseId ||
        storedLicensePayload?.companyId !== license.company_id ||
        storedManifestPayload?.companyId !== license.company_id) {
      await client.query("COMMIT");
      return response(403, { ok: false, error: "The signed commercial artefacts do not match a paid proposal for this company licence." });
    }

    if (license.company_status !== "active" || license.status !== "active") {
      await client.query("COMMIT");
      return response(403, { ok: false, status: "locked", error: "This company subscription is suspended or revoked." });
    }
    if (new Date(license.starts_at).getTime() > Date.now()) {
      await client.query("COMMIT");
      return response(403, { ok: false, error: "This company subscription has not reached its start date." });
    }
    if (new Date(license.expires_at).getTime() <= Date.now()) {
      await client.query("UPDATE licenses SET status='expired',updated_at=NOW() WHERE id=$1 AND status='active'", [licenseId]);
      await client.query("COMMIT");
      return response(402, { ok: false, status: "expired", error: "This company subscription has expired." });
    }

    const activationSecretHash = hashServerValue("activation-secret", activationSecret);
    const fingerprintHash = hashServerValue("installation-fingerprint", fingerprint);
    const sameInstallation = license.installation_id === installationId;
    if (license.installation_id && !sameInstallation) {
      await client.query("COMMIT");
      return response(409, { ok: false, error: "This company subscription is already bound to another OVA installation. Request an authorised activation reset." });
    }
    if (sameInstallation && (
      !license.activation_secret_hash || !safeHashEquals(license.activation_secret_hash, activationSecretHash) ||
      !license.fingerprint_hash || !safeHashEquals(license.fingerprint_hash, fingerprintHash)
    )) {
      await client.query("COMMIT");
      return response(409, { ok: false, error: "The existing OVA installation binding does not match these credentials." });
    }

    const activation = await client.query<{ id: string; deactivated_at: Date | null }>(
      `SELECT id::text,deactivated_at FROM license_activations
        WHERE license_id=$1 AND installation_id=$2
        FOR UPDATE`,
      [licenseId, installationId],
    );
    const alreadyBound = sameInstallation && activation.rows[0]?.deactivated_at === null;
    if (!alreadyBound) {
      await client.query(
        `UPDATE licenses
            SET installation_id=$2,fingerprint_hash=$3,activation_secret_hash=$4,
                activated_at=NOW(),last_validated_at=NOW(),updated_at=NOW()
          WHERE id=$1 AND status='active'`,
        [licenseId, installationId, fingerprintHash, activationSecretHash],
      );
      await client.query(
        `INSERT INTO license_activations
          (license_id,installation_id,fingerprint_hash,server_version,accepted_terms_version,accepted_documents,accepted_at,accepted_ip_hash)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,NOW(),$7)
         ON CONFLICT (license_id,installation_id) DO UPDATE SET
          fingerprint_hash=EXCLUDED.fingerprint_hash,server_version=EXCLUDED.server_version,
          accepted_terms_version=EXCLUDED.accepted_terms_version,
          accepted_documents=EXCLUDED.accepted_documents,accepted_at=NOW(),
          activated_at=NOW(),last_seen_at=NOW(),deactivated_at=NULL`,
        [licenseId, installationId, fingerprintHash, serverVersion, termsVersion,
          JSON.stringify(REQUIRED_TERMS.map((code) => ({ code, version: currentTerms.get(code) }))), ipHash],
      );
      await client.query(
        `INSERT INTO terms_acceptances
          (license_id,company_id,installation_id,accepted_by,accepted_documents,accepted_ip_hash)
         VALUES ($1,$2,$3,$4,$5::jsonb,$6)`,
        [licenseId, license.company_id, installationId, acceptedBy,
          JSON.stringify(REQUIRED_TERMS.map((code) => ({ code, version: currentTerms.get(code) }))), ipHash],
      );
    }

    const licenseForToken = {
      ...license,
      installation_id: installationId,
      fingerprint_hash: fingerprintHash,
    } as LicenseRow;
    const issuer = (await getPlatformRuntimeSettings()).endpoints.publicBaseUrl;
    const entitlementToken = await signLicenseEntitlement(
      licenseForToken,
      installationId,
      createHash("sha256").update(fingerprint).digest("hex"),
      issuer,
    );
    await client.query("UPDATE license_activation_attempts SET succeeded=TRUE WHERE id=$1", [attempt.rows[0].id]);
    await client.query("UPDATE licenses SET last_validated_at=NOW() WHERE id=$1", [licenseId]);
    await client.query("COMMIT");

    const controlPolicy = await getOvaControlPolicy();
    return response(200, {
      ok: true,
      entitlementToken,
      activationSecret,
      company: { id: license.company_id, name: license.company_name },
      plan: { code: license.plan_code, name: license.plan_name, months: license.duration_months },
      expiresAt: new Date(license.expires_at).toISOString(),
      controlPolicy,
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    console.error("ANERP commercial OVA registration failed:", error);
    return response(503, { ok: false, error: "The ANERP licensing service could not register this OVA installation." });
  } finally {
    client.release();
  }
}
