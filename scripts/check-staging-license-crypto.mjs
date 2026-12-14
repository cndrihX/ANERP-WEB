import { createHash, createPrivateKey, createPublicKey, createSign, createVerify } from "node:crypto";

const STAGING_KEY_ID = "anerp-license-staging-v1";
const STAGING_BRANCH = "feat/sandbox-session-lifecycle";
const EXPECTED_PUBLIC_KEY_SHA256_DER = "70630a718ca9c3ed3428b3430ee3d7382f57081cf93aaa24fa95f622695e607c";

if (process.env.ANERP_LICENSE_KEY_ID !== STAGING_KEY_ID) {
  console.log("[staging-key-check] skipped: production/default entitlement key selected.");
  process.exit(0);
}

if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "preview") {
  throw new Error("[staging-key-check] Staging key id must never be used in Production.");
}
if (process.env.VERCEL_GIT_COMMIT_REF && process.env.VERCEL_GIT_COMMIT_REF !== STAGING_BRANCH) {
  throw new Error("[staging-key-check] Staging key id is only valid on the designated Preview branch.");
}

const privateValue = process.env.ANERP_LICENSE_PRIVATE_KEY || "";
const privatePem = (privateValue.startsWith("base64:")
  ? Buffer.from(privateValue.slice("base64:".length), "base64").toString("utf8")
  : privateValue
).replace(/\\n/g, "\n");
if (!privatePem) throw new Error("[staging-key-check] ANERP_LICENSE_PRIVATE_KEY is missing.");

const privateKey = createPrivateKey(privatePem);
const publicKey = createPublicKey(privateKey);
const publicDer = publicKey.export({ type: "spki", format: "der" });
const fingerprint = createHash("sha256").update(publicDer).digest("hex");
const modulusBits = privateKey.asymmetricKeyDetails?.modulusLength;

if (modulusBits !== 3072) throw new Error("[staging-key-check] Expected an RSA-3072 signing key.");
if (fingerprint !== EXPECTED_PUBLIC_KEY_SHA256_DER) {
  throw new Error("[staging-key-check] Vercel private key does not match the committed OVA staging public key.");
}

const challenge = "ANERP staging entitlement key-pair self-test v1";
const signer = createSign("RSA-SHA256");
signer.update(challenge);
signer.end();
const signature = signer.sign(privateKey);
const verifier = createVerify("RSA-SHA256");
verifier.update(challenge);
verifier.end();
if (!verifier.verify(publicKey, signature)) {
  throw new Error("[staging-key-check] RSA challenge signature verification failed.");
}

if ((process.env.ANERP_LICENSE_HASH_SECRET || "").length < 32) {
  throw new Error("[staging-key-check] Staging licence hash secret is missing or too short.");
}
for (const key of ["ANERP_LICENSE_ENCRYPTION_KEY", "ANERP_RECEIPT_ENCRYPTION_KEY"]) {
  if (!/^[0-9a-f]{64}$/i.test(process.env[key] || "")) {
    throw new Error(`[staging-key-check] ${key} must be a 32-byte hexadecimal key.`);
  }
}
if ((process.env.AUTH_SECRET || "").length < 32) {
  throw new Error("[staging-key-check] Staging AUTH_SECRET is missing or too short.");
}

console.log("[staging-key-check] PASS: RSA-3072 private/public pair, pinned DER SHA-256 fingerprint, signing challenge, and staging secret formats verified.");
console.log(`[staging-key-check] public fingerprint SHA256(DER): ${fingerprint}`);
