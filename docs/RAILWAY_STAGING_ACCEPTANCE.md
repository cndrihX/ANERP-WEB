# Railway-backed staging acceptance

This workflow runs read-only acceptance checks for the ANERP-WEB Preview deployment. While it is on the feature branch, it is triggered by pushes to `chore/railway-staging-ssh-acceptance` only. It is not triggered by pull requests or by changes to either repository's `main` branch.

The `workflow_dispatch` trigger is retained for later use after this workflow file exists on the repository's default branch. GitHub does not accept manual-dispatch events for a workflow file that exists only on a non-default branch.

## What it checks

- Loads the published evaluation sign-in page and reads the shared synthetic test password from the page at run time (it never prints or stores the password).
- Signs in using the synthetic evaluation administrator, employee self-service and Finance GL Staff accounts.
- Confirms the administrator is visibly read-only, employee self-service does not receive Finance navigation, and Finance GL Staff does not receive the sensitive overview totals.
- Confirms the platform and customer portal use their separate sign-in surfaces.
- Checks the credentials and sandbox authentication providers.
- Separately discovers the Railway Ubuntu SSH host fingerprint and, when credentials are configured, verifies key-only SSH access to the Railway Ubuntu service.

No business records are created, changed, approved, rejected, activated, deleted or exported.

## GitHub Actions configuration

In **cndrihX/ANERP-WEB → Settings → Secrets and variables → Actions**, configure:

| Type | Name | Value |
|---|---|---|
| Repository secret | `RAILWAY_SSH_PRIVATE_KEY` | Entire contents of the generated OpenSSH private-key file supplied with this setup. Keep it out of Git and pull requests. |
| Repository variable | `RAILWAY_SSH_HOST_FINGERPRINT` | The independently verified SHA256 fingerprint of Railway's Ed25519 SSH host key. |

The corresponding public key is already configured on Railway as `SSH_AUTHORIZED_KEYS`; SSH password authentication is disabled (`SSH_PASSWORD_AUTH=false`). The Ubuntu login remains `ubuntu`, through `altaria.proxy.rlwy.net:43712`.

### First-time host-key pinning

1. Pushes to `chore/railway-staging-ssh-acceptance` automatically start **ANERP staging acceptance**. The first run discovers the Railway SSH fingerprint and runs the browser acceptance checks. The SSH preflight is intentionally skipped until the fingerprint variable is set.
2. Open the **Discover Railway SSH host fingerprint** job and note its SHA256 fingerprint. This first scan is only an observation and is not trusted automatically.
3. From a trusted Windows machine, independently run in PowerShell:

   ```powershell
   ssh-keyscan -p 43712 -t ed25519 altaria.proxy.rlwy.net 2>$null | ssh-keygen -lf - -E sha256
   ```

4. Confirm that the independent fingerprint matches the workflow output, then save the exact `SHA256:...` value as the repository variable `RAILWAY_SSH_HOST_FINGERPRINT`.
5. The repository secret `RAILWAY_SSH_PRIVATE_KEY` should already contain the supplied private key file's full contents. Do not paste the key into chat or commit it.
6. After the fingerprint variable is saved, push another change to this feature branch to start a fresh run. The Railway SSH job will compare the pinned fingerprint before attempting key-only login and will refuse the connection on any mismatch.

Until both repository settings exist, the browser acceptance job can run and the SSH job is intentionally skipped.

## Security note on the existing web terminal

The current upstream Ubuntu web-terminal image logs ttyd's credential option in reversible Base64 form during startup. Anyone who can read this Railway service's deployment logs can recover the browser-terminal password. This workflow does not read or repeat that value. Keep Railway log access restricted; before treating the browser terminal as hardened, remove its public web domain or replace/patch the image so credentials are not logged. SSH access is separately configured for public-key authentication only.

## Scope and release boundaries

- The branch-push trigger is limited to `chore/railway-staging-ssh-acceptance`.
- It does not deploy ANERP-WEB or touch either repository's `main` branch.
- It does not merge or update the existing draft PRs.
- The Railway service change is limited to `SSH_AUTHORIZED_KEYS` and `SSH_PASSWORD_AUTH=false`.
- A passing browser smoke test is not a substitute for a clean ESXi OVA export/import/boot/recovery drill, tenant-isolation review or statutory acceptance.
