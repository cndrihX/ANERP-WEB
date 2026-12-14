# ANERP-WEB staging acceptance boundary

**Staging branch:** `feat/sandbox-session-lifecycle`  
**Preview origin:** `https://anerp-web-git-feat-sandbox-session-lifecycle-casndrih.vercel.app`  
**Database:** Neon child branch `anerp-staging-2026-12-14` in the synthetic `anerp-demo` project.

## Isolation

The Preview branch has a branch-specific `DATABASE_URL`; Production continues to use its existing database URL. Staging also has its own `AUTH_SECRET`, RSA signing key, key hash secret, receipt/licence encryption keys, and `ANERP_LICENSE_KEY_ID=anerp-license-staging-v1`. All of those Vercel overrides target Preview only and are scoped to this Git branch.

Before new staging crypto keys were configured, the cloned database was checked for encrypted and hashed key-bearing data. It contained no licence rows, no license activations, no payment records, no activation attempts, and no platform API key entries. The platform bootstrap invitation rows use a direct SHA-256 token digest, not `ANERP_LICENSE_HASH_SECRET`; they remain unaffected by the staging hash-key rotation.

## Entitlement key pairing

- The staging private key is held only as a sensitive Vercel Preview environment variable.
- The matching public key is committed as `deploy/license-staging-public-key.pem` in the OVA staging feature branch.
- The public-key SHA-256 fingerprint is calculated over the DER SubjectPublicKeyInfo bytes:
  `70630a718ca9c3ed3428b3430ee3d7382f57081cf93aaa24fa95f622695e607c`.
- The OVA staging container must set `ANERP_LICENSE_PUBLIC_KEY=config/anerp-license-staging-public-key.pem` and `ANERP_LICENSE_KEY_ID=anerp-license-staging-v1`. Its production defaults remain the existing production PEM and `anerp-license-v1`.
- The OVA validates the JWT `kid` as well as the RS256 signature. A staging-signed entitlement therefore cannot be accepted under the production key ID.

The Preview-only `GET /api/staging/license-key` diagnostic derives the public key from the configured private key, verifies a signing challenge, compares the derived public-key fingerprint with the committed staging public key fingerprint, and reports only non-secret readiness metadata. It returns 404 outside the named Preview branch.

## Remaining gates and external dependencies

The central evaluation database and crypto boundary are prepared. Do not treat this as a complete staging acceptance run:
- The portal-to-OVA provisioning adapter still needs a dedicated reachable Laravel staging API and its matching HMAC secret. The connected Railway services are Ubuntu shell/terminal services, not an ANERP Laravel API endpoint, so no endpoint or secret has been invented.
- IRC/ITAS acceptance requires official test-channel confirmation and authorised filing evidence.
- EFTPOS acceptance requires a named PNG acquirer, sandbox/terminal and provider-issued credentials.
- Mail/SMS delivery acceptance requires controlled provider accounts and real test delivery receipts.
- Statutory sign-off requires an independent PNG-qualified adviser and signed calculation review.

No Production environment variable or domain was modified by this staging setup.
