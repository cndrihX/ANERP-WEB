import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createPrivateKey,
  createPublicKey,
  createSign,
  createVerify,
  generateKeyPairSync,
  randomBytes,
} from "node:crypto";
import { Pool } from "pg";

const STAGING_BRANCH = "feat/sandbox-session-lifecycle";
const STAGING_KEY_ID = "anerp-license-staging-v1";
const SETTINGS_KEY = "staging_entitlement_signing_key";

if (process.env.ANERP_LICENSE_KEY_ID !== STAGING_KEY_ID) {
  console.log("[staging-key-check] skipped: production/default entitlement key selected.");
  process.exit(0);
}
if (process.env.VERCEL_ENV !== "preview" || process.env.VERCEL_GIT_COMMIT_REF !== STAGING_BRANCH) {
  throw new Error("[staging-key-check] Staging key initialization is restricted to the designated Vercel Preview branch.");
}

const databaseUrl = process.env.DATABASE_URL || "";
if (!databaseUrl) throw new Error("[staging-key-check] DATABASE_URL is required for the isolated staging key store.");

function hexKey(name) {
  const value = process.env[name] || "";
  if (!/^[0-9a-f]{64}$/i.test(value)) throw new Error(`[staging-key-check] ${name} must be a 32-byte hexadecimal key.`);
  return Buffer.from(value, "hex");
}

const encryptionKey = hexKey("ANERP_LICENSE_ENCRYPTION_KEY");
hexKey("ANERP_RECEIPT_ENCRYPTION_KEY");
if ((process.env.ANERP_LICENSE_HASH_SECRET || "").length < 32) {
  throw new Error("[staging-key-check] Staging licence hash secret is missing or too short.");
}
if ((process.env.AUTH_SECRET || "").length < 32) {
  throw new Error("[staging-key-check] Staging AUTH_SECRET is missing or too short.");
}

function encryptPrivateKey(privatePem) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(privatePem, "utf8"), cipher.final()]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), encrypted]).toString("base64");
}

function decryptPrivateKey(encoded) {
  const envelope = Buffer.from(encoded, "base64");
  if (envelope.length < 30 || envelope[0] !== 1) throw new Error("The stored staging private-key envelope is invalid.");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey, envelope.subarray(1, 13));
  decipher.setAuthTag(envelope.subarray(13, 29));
  return Buffer.concat([decipher.update(envelope.subarray(29)), decipher.final()]).toString("utf8");
}

function publicFingerprint(publicKeyInput) {
  const key = typeof publicKeyInput === "string" ? createPublicKey(publicKeyInput) : publicKeyInput;
  const der = key.export({ type: "spki", format: "der" });
  return createHash("sha256").update(der).digest("hex");
}

const pool = new Pool({
  connectionString: databaseUrl,
  max: 1,
  connectionTimeoutMillis: 8000,
  statement_timeout: 12000,
  ssl: databaseUrl.includes(".neon.tech") ? { rejectUnauthorized: true } : undefined,
});

let client;
try {
  client = await pool.connect();
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(0, hashtext($1))", [SETTINGS_KEY]);

  let result = await client.query("SELECT value FROM platform_settings WHERE key=$1 FOR UPDATE", [SETTINGS_KEY]);
  if (!result.rows[0]?.value) {
    const pair = generateKeyPairSync("rsa", {
      modulusLength: 3072,
      publicKeyEncoding: { type: "spki", format: "pem" },
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
    });
    const fingerprint = publicFingerprint(pair.publicKey);
    const record = {
      version: 1,
      keyId: STAGING_KEY_ID,
      algorithm: "RSA-3072",
      publicKeyPem: pair.publicKey,
      fingerprintSha256Der: fingerprint,
      encryptedPrivateKeyBase64: encryptPrivateKey(pair.privateKey),
      createdAt: new Date().toISOString(),
    };
    await client.query(
      "INSERT INTO platform_settings (key,value,updated_at) VALUES ($1,$2::jsonb,NOW()) ON CONFLICT (key) DO NOTHING",
      [SETTINGS_KEY, JSON.stringify(record)],
    );
    result = await client.query("SELECT value FROM platform_settings WHERE key=$1 FOR UPDATE", [SETTINGS_KEY]);
  }

  const record = result.rows[0]?.value;
  if (!record || record.keyId !== STAGING_KEY_ID || record.algorithm !== "RSA-3072") {
    throw new Error("[staging-key-check] Stored staging signing-key metadata is invalid.");
  }
  const privatePem = decryptPrivateKey(record.encryptedPrivateKeyBase64 || "");
  const privateKey = createPrivateKey(privatePem);
  const modulusBits = privateKey.asymmetricKeyDetails?.modulusLength;
  const privateDerivedPublic = createPublicKey(privateKey);
  const fingerprint = publicFingerprint(privateDerivedPublic.export({ type: "spki", format: "pem" }));
  const storedFingerprint = publicFingerprint(record.publicKeyPem || "");

  if (
    modulusBits !== 3072 ||
    fingerprint !== record.fingerprintSha256Der ||
    storedFingerprint !== record.fingerprintSha256Der
  ) {
    throw new Error("[staging-key-check] Staging RSA key pair or pinned fingerprint does not match.");
  }

  const challenge = "ANERP staging entitlement key-pair self-test v1";
  const signer = createSign("RSA-SHA256");
  signer.update(challenge);
  signer.end();
  const signature = signer.sign(privateKey);
  const verifier = createVerify("RSA-SHA256");
  verifier.update(challenge);
  verifier.end();
  if (!verifier.verify(record.publicKeyPem, signature)) {
    throw new Error("[staging-key-check] Staging RSA challenge signature verification failed.");
  }

  await client.query("COMMIT");
  console.log("[staging-key-check] PASS: isolated DB key record, AES-256-GCM decryption, RSA-3072 key pair and challenge signature verified.");
  console.log(`[staging-key-check] public fingerprint SHA256(DER/SPKI): ${fingerprint}`);
} catch (error) {
  if (client) await client.query("ROLLBACK").catch(() => undefined);
  throw error;
} finally {
  client?.release();
  await pool.end();
}
