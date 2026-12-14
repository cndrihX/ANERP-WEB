# Railway-backed staging acceptance

This workflow is a **manual, read-only acceptance runner** for the ANERP-WEB Preview deployment. It is deliberately not triggered by pushes or pull requests.

## What it checks

- Loads the published evaluation sign-in page and reads the shared synthetic test password from the page at run time (it never prints or stores the password).
- Signs in using the synthetic evaluation administrator, employee self-service and Finance GL Staff accounts.
- Confirms the administrator is visibly read-only, employee self-service does not receive Finance navigation, and Finance GL Staff does not receive the sensitive overview totals.
- Confirms the platform and customer portal use their separate sign-in surfaces.
- Checks the credentials and sandbox authentication providers.
- Separately discovers the Railway Ubuntu SSH host fingerprint and, when credentials are configured, verifies key-only SSH access to the Railway Ubuntu service.

No business records are created, changed, approved, rejected, activated, deleted or exported.

## GitHub Actions configuration

In **cndrihX/ANERP-WEB → Settings → Secrets and variables → Actions**, add:

| Type | Name | Value |
|---|---|---|
| Repository secret | `RAILWAY_SSH_PRIVATE_KEY` | Entire contents of the generated OpenSSH private-key file supplied with this setup. Keep it out of Git and pull requests. |
| Repository variable | `RAILWAY_SSH_HOST_FINGERPRINT` | The verified SHA256 fingerprint of Railway's Ed25519 SSH host key. |

The corresponding public key is already configured on Railway as `SSH_AUTHORIZED_KEYS`; SSH password authentication is disabled (`SSH_PASSWORD_AUTH=false`). The Ubuntu login remains `ubuntu`, through `altaria.proxy.rlwy.net:43712`.

### First-time host-key pinning

1. Run **ANERP staging acceptance** manually from the `chore/railway-staging-ssh-acceptance` branch.
2. Open the **Discover Railway SSH host fingerprint** job and note its SHA256 fingerprint. That first scan is only an observation and is not trusted automatically.
3. From a trusted machine, independently run:

   ```bash
   ssh-keyscan -p 43712 -t ed25519 altaria.proxy.rlwy.net 2>/dev/null | ssh-keygen -lf - -E sha256
   ```

4. Confirm that the independent fingerprint matches the workflow output, then save the `SHA256:...` value as the repository variable `RAILWAY_SSH_HOST_FINGERPRINT`.
5. Save the supplied private key file's full contents as the repository secret `RAILWAY_SSH_PRIVATE_KEY`.
6. Run the workflow again. The Railway SSH job will refuse the connection if the pinned fingerprint does not match.

Until both repository settings exist, the browser acceptance job can run and the SSH job is intentionally skipped.

## Security note on the existing web terminal

The current upstream Ubuntu web-terminal image logs ttyd's credential option in reversible Base64 form during startup. Anyone who can read this Railway service's deployment logs can recover the browser-terminal password. This workflow does not read or repeat that value. Keep Railway log access restricted; before treating the browser terminal as hardened, remove its public web domain or replace/patch the image so credentials are not logged. SSH access is separately configured for public-key authentication only.

## Scope and release boundaries

- The workflow is manual only.
- It does not deploy ANERP-WEB or touch either repository's `main` branch.
- It does not merge or update the existing draft PRs.
- The Railway service change is limited to `SSH_AUTHORIZED_KEYS` and `SSH_PASSWORD_AUTH=false`.
- A passing browser smoke test is not a substitute for a clean ESXi OVA export/import/boot/recovery drill, tenant-isolation review or statutory acceptance.
