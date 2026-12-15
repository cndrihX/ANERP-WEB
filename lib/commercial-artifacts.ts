import { createPrivateKey, createSign, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import {
  encryptPlatformSecret,
  getEntitlementSigningPrivateKey,
  hashServerValue,
  isEntitlementSigningKeyReady,
  newLicenseKey,
} from "@/lib/platform-crypto";

type JsonRecord = Record<string, unknown>;

function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    const record = value as JsonRecord;
    return "{" + Object.keys(record).sort().map((key) => JSON.stringify(key) + ":" + canonical(record[key])).join(",") + "}";
  }
  return JSON.stringify(value);
}

async function commercialSigningKey() {
  const pem = await getEntitlementSigningPrivateKey();
  const key = createPrivateKey(pem);
  const modulusLength = key.asymmetricKeyDetails?.modulusLength ?? 0;
  if (key.asymmetricKeyType !== "rsa" || modulusLength < 2048) {
    throw new Error("The configured ANERP commercial signing key must be RSA 2048-bit or stronger.");
  }
  return key;
}

export async function isCommercialArtifactSignerReady(): Promise<boolean> {
  return isEntitlementSigningKeyReady();
}

export async function signCommercialArtifact(kind: "license" | "blueprint-manifest", payload: JsonRecord) {
  const key = await commercialSigningKey();
  const envelope = {
    format: "anerp-signed-artifact",
    schemaVersion: "1.0",
    kind,
    algorithm: "RS256",
    keyId: process.env.ANERP_LICENSE_KEY_ID || "anerp-license-v1",
    payload,
  };
  const signer = createSign("RSA-SHA256");
  signer.update(canonical(envelope));
  signer.end();
  return { ...envelope, signature: signer.sign(key).toString("base64") };
}

export async function fulfillCommercialProposal(client: PoolClient, proposalId: string, actorId: number | null) {
  const found = await client.query(
    `SELECT p.*,c.display_name AS company_name,c.legal_name
       FROM commercial_blueprint_proposals p
       JOIN platform_companies c ON c.id=p.company_id
      WHERE p.id=$1 FOR UPDATE OF p`,
    [proposalId],
  );
  const proposal = found.rows[0];
  if (!proposal) throw new Error("Commercial proposal not found.");
  if (proposal.status === "paid" && proposal.license_artifact && proposal.blueprint_manifest) {
    return { alreadyPaid: true, licenseArtifact: proposal.license_artifact, blueprintManifest: proposal.blueprint_manifest, licenseId: proposal.license_id };
  }
  if (proposal.status !== "approved" || !["pending", "pending_review"].includes(proposal.payment_status)) {
    throw new Error("Only an approved proposal with a pending verified payment can be fulfilled.");
  }

  const existing = await client.query("SELECT id::text,status,expires_at FROM licenses WHERE company_id=$1 FOR UPDATE", [proposal.company_id]);
  const licenseId = existing.rows[0]?.id || randomUUID();
  const now = new Date();
  const key = newLicenseKey();
  const termMonths = Number(proposal.term_months || 12);
  if (!Number.isSafeInteger(termMonths) || termMonths < 1 || termMonths > 60) {
    throw new Error("Commercial proposal licence term is invalid.");
  }
  const metadata = {
    coverage: "company",
    commercialProposalId: proposal.id,
    blueprintCode: proposal.blueprint_code,
    blueprintVersion: proposal.blueprint_version,
    enabledModules: proposal.enabled_modules,
    maxUsers: proposal.max_users,
    maxBranches: proposal.branch_count,
    maxWarehouses: proposal.warehouse_count,
    commercialTermMonths: termMonths,
  };
  let expiresAt: Date;
  if (existing.rows[0]) {
    const renewedLicense = await client.query(
      `UPDATE licenses SET status='active',plan_code='ova_annual',
          expires_at=GREATEST(expires_at,NOW())+make_interval(months=>$2),
          key_hash=$3,key_ciphertext=$4,key_encryption_version=1,key_revealed_at=NULL,
          metadata=COALESCE(metadata,'{}'::jsonb)||$5::jsonb,updated_by=$6,updated_at=NOW()
        WHERE id=$1 RETURNING expires_at`,
      [licenseId, termMonths, hashServerValue("license-key", key), encryptPlatformSecret(key), JSON.stringify(metadata), actorId],
    );
    expiresAt = new Date(renewedLicense.rows[0].expires_at);
  } else {
    const insertedLicense = await client.query(
      `INSERT INTO licenses(id,company_id,plan_code,key_hash,key_ciphertext,key_encryption_version,status,starts_at,expires_at,created_by,updated_by,metadata)
       VALUES($1,$2,'ova_annual',$3,$4,1,'active',NOW(),NOW()+make_interval(months=>$5),$6,$6,$7::jsonb)
       RETURNING expires_at`,
      [licenseId, proposal.company_id, hashServerValue("license-key", key), encryptPlatformSecret(key), termMonths, actorId, JSON.stringify(metadata)],
    );
    expiresAt = new Date(insertedLicense.rows[0].expires_at);
  }

  const licensePayload = {
    licenseId,
    proposalId: proposal.id,
    proposalNumber: proposal.proposal_number,
    companyId: proposal.company_id,
    companyName: proposal.company_name,
    planCode: "ova_annual",
    planName: "Commercial OVA Licence",
    country: "PG",
    currency: "PGK",
    status: "active",
    issuedAt: now.toISOString(),
    expiresAt: expiresAt.toISOString(),
    entitlements: {
      maxUsers: Number(proposal.max_users),
      maxBranches: Number(proposal.branch_count),
      maxWarehouses: Number(proposal.warehouse_count),
      enabledModules: proposal.enabled_modules || [],
    },
    commercial: {
      subtotal: Number(proposal.subtotal),
      gstRate: 0.10,
      gstAmount: Number(proposal.gst_amount),
      totalAmount: Number(proposal.total_amount),
      currency: "PGK",
      termMonths,
    },
  };
  const manifestPayload = {
    manifestId: randomUUID(),
    proposalId: proposal.id,
    proposalNumber: proposal.proposal_number,
    companyId: proposal.company_id,
    companyName: proposal.company_name,
    country: "PG",
    currency: "PGK",
    issuedAt: now.toISOString(),
    blueprint: proposal.blueprint_snapshot,
    organization: proposal.graph_snapshot,
    entitlements: licensePayload.entitlements,
    statutoryDefaults: {
      authority: "Papua New Guinea",
      ircSwt: { enabled: true, authority: "Internal Revenue Commission", rate: null, requiresConfiguration: true },
      superannuation: { enabled: true, employeeRate: 6, employerRate: 8.4, fundProvider: null, requiresReview: true, requiresConfiguration: true, source: "ANERP PNG statutory blueprint baseline" },
      gst: { enabled: true, rate: 0.10, currency: "PGK" },
      auditRetention: { enabled: true, retentionYears: null, mode: "append_only", requiresConfirmation: true },
    },
  };
  const [licenseArtifact, blueprintManifest] = await Promise.all([
    signCommercialArtifact("license", licensePayload),
    signCommercialArtifact("blueprint-manifest", manifestPayload),
  ]);
  await client.query(
    `UPDATE commercial_blueprint_proposals
        SET status='paid',payment_status='paid',payment_verified_by=$2,
            payment_verified_at=COALESCE(payment_verified_at,NOW()),paid_at=COALESCE(paid_at,NOW()),
            license_id=$3,license_artifact=$4::jsonb,blueprint_manifest=$5::jsonb,
            artifacts_issued_at=NOW(),updated_at=NOW()
      WHERE id=$1`,
    [proposalId, actorId, licenseId, JSON.stringify(licenseArtifact), JSON.stringify(blueprintManifest)],
  );
  return { alreadyPaid: false, licenseArtifact, blueprintManifest, licenseId };
}
