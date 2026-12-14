# Railway-backed staging acceptance

This branch-scoped workflow runs read-only ANERP-WEB acceptance checks and a key-only SSH preflight against the Railway Ubuntu service. Pushes to `chore/railway-staging-ssh-acceptance` start it; it does not run on pull requests or on either repository's `main` branch.

After changing repository Actions secrets or variables, a documentation-only commit on this feature branch can be used to rerun the checks. The workflow file remains branch-scoped, so this avoids changing the default branch merely to enable manual dispatch.

## What it checks

- Discovers the Railway Ubuntu Ed25519 host key and reports its SHA256 fingerprint.
- Verifies that the repository's SSH private-key secret and independently pinned host fingerprint are configured without revealing either value.
- Connects to Railway as `ubuntu` using public-key authentication only, verifies the pinned host key, and checks that the expected authorized key is installed.
- When Vercel automation access is configured, runs Playwright browser checks against the private Preview deployment: evaluation admin read-only access, employee scope, Finance GL sensitive-value masking, separate platform/customer sign-in surfaces, and authentication providers.
- The Finance GL Staff check expects the isolated demo tenant to contain `finance.gl.staff@anerp.test` with an active `finance_gl_staff` membership. Its idempotent recovery seed is `sql/seeds/2026_12_14_demo_finance_gl_staff_repair.sql`; apply it only to the ANERP Web evaluation database, never to a customer OVA database.

No business records are created, changed, approved, rejected, activated, deleted or exported.

## GitHub Actions configuration

In **cndrihX/ANERP-WEB → Settings → Secrets and variables → Actions**, configure:

| Type | Name | Value |
|---|---|---|
| Repository secret | `RAILWAY_SSH_PRIVATE_KEY` | Entire contents of the generated OpenSSH private-key file. Keep it out of Git and pull requests. |
| Repository variable | `RAILWAY_SSH_HOST_FINGERPRINT` | Independently verified Ed25519 SHA256 fingerprint: `SHA256:E+Xnrt2b8Q1jOsWQdZ2EJNCUGtJir8QQyrbjAc+vsHs`. |
| Repository secret | `VERCEL_AUTOMATION_BYPASS_SECRET` | Optional for SSH; required only for automated browser tests of the protected Vercel Preview. |

The Railway public key is already configured on the Ubuntu service as `SSH_AUTHORIZED_KEYS`; SSH password authentication is disabled (`SSH_PASSWORD_AUTH=false`). The login remains `ubuntu@altaria.proxy.rlwy.net:43712`.

### Vercel Preview browser access

The ANERP Vercel project has Vercel Authentication enabled for non-custom deployment URLs. GitHub-hosted runners therefore cannot load the Preview page anonymously. The workflow skips the browser job rather than weakening or disabling Preview protection.

To enable the browser tests while keeping Preview protection enabled:

1. In the Vercel dashboard, open project **anerp-web** under team **casndrih**.
2. Open **Settings → Deployment Protection → Protection Bypass for Automation** and generate a dedicated automation secret with a descriptive note such as `GitHub Actions staging acceptance`.
3. Add the generated value in GitHub under **Settings → Secrets and variables → Actions → Secrets** as `VERCEL_AUTOMATION_BYPASS_SECRET`.
4. Do not commit the value or paste it into chat. The browser runner sends it only in the `x-vercel-protection-bypass` request header.

Without this Vercel secret, the browser job is intentionally skipped; the Railway SSH preflight still runs independently.

## Railway host-key verification

The host-key discovery job observed this Ed25519 fingerprint, and it was independently matched from a trusted Windows PowerShell session on 14 December 2026:

```text
SHA256:E+Xnrt2b8Q1jOsWQdZ2EJNCUGtJir8QQyrbjAc+vsHs
```

The workflow compares the currently observed host key against the repository variable before attempting SSH. Any mismatch fails closed.

## Security note on the existing web terminal

The current upstream Ubuntu web-terminal image logs ttyd's credential option in reversible Base64 form during startup. Anyone who can read this Railway service's deployment logs can recover the browser-terminal password. Keep Railway log access restricted; before treating the browser terminal as hardened, remove its public web domain or replace/patch the image so credentials are not logged. SSH access is separately configured for public-key authentication only.

## Scope and release boundaries

- The push trigger is limited to `chore/railway-staging-ssh-acceptance`.
- It does not deploy ANERP-WEB or touch either repository's `main` branch.
- It does not merge or update the existing draft PRs.
- The Railway service change is limited to `SSH_AUTHORIZED_KEYS` and `SSH_PASSWORD_AUTH=false`.
- A passing smoke test is not a substitute for an ESXi OVA export/import/boot/recovery drill, tenant-isolation review or statutory acceptance.
