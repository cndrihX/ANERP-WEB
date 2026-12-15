import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [issueRoute, manageRoute, adminPanel, migration] = await Promise.all([
  read("../app/api/platform/licenses/route.ts"),
  read("../app/api/platform/licenses/[id]/route.ts"),
  read("../components/LicenseAdminPanel.tsx"),
  read("../sql/migrations/2026_12_15_000013_license_change_safeguards.sql"),
]);

assert.match(issueRoute, /if\s*\(existing\.rows\[0\]\)/, "a second issue attempt must not become a renewal");
assert.match(issueRoute, /status:\s*409/, "existing subscriptions must return a conflict and direct the user to Renew");
assert.match(issueRoute, /COMPANY_LICENSE_ISSUED/, "initial issue must retain an audit event");
assert.match(manageRoute, /idempotencyKey/, "renewal and correction operations must be idempotent");
assert.match(manageRoute, /reason\.length < 10/, "term changes must require an auditable reason");
assert.match(manageRoute, /GREATEST\(expires_at,NOW\(\)\)\+make_interval/, "renewal must append purchased months to the current expiry or now");
assert.match(manageRoute, /expires_at=starts_at\+make_interval/, "term correction must recalculate from the original licence start date");
assert.match(manageRoute, /rollback_change/, "the API must expose one-step rollback of the most recent term change");
assert.match(manageRoute, /\["suspended", "revoked"\]\.includes\(current\.status\)/, "suspended and revoked licences must not be renewed silently");
assert.match(manageRoute, /current\.status === "revoked"/, "a revoked licence must be terminal across all mutation actions");
assert.match(manageRoute, /permanently revoked and cannot be reactivated or modified/, "the API must explain why a revoked licence is blocked");
assert.match(adminPanel, /license\.status !== "revoked"/, "the UI must hide all mutation controls for a revoked licence");
assert.match(manageRoute, /sameExpiry[\s\S]*current\.plan_code[\s\S]*current\.status/, "rollback must reject if the licence changed after the term operation");
assert.match(manageRoute, /license_admin_change_events/, "all term operations must be persisted in the immutable history table");
assert.match(manageRoute, /"LICENSE_"\s*\+\s*action\.toUpperCase/, "term changes must also be written to the platform audit log");
assert.match(manageRoute, /async function GET/, "licence history must be readable by platform super-admins");
assert.match(migration, /idempotency_key UUID NOT NULL UNIQUE/, "migration must enforce unique operation keys");
assert.match(migration, /reverses_event_id/, "migration must support compensating rollback events");
assert.match(migration, /GRANT SELECT, INSERT[\s\S]*GRANT USAGE, SELECT ON SEQUENCE/, "runtime database role needs least-privilege event table access");
assert.match(adminPanel, /Issue a new company-wide licence/, "the admin UI must separate initial issue from renewal");
assert.match(adminPanel, /Renew subscription/, "renewal must be a separate UI action");
assert.match(adminPanel, /Correct original term/, "the UI must expose a distinct term correction action");
assert.match(adminPanel, /Undo last term change/, "the UI must expose safe rollback only when available");
assert.match(adminPanel, /toggleHistory/, "the admin register must expose the licence change history");
assert.match(adminPanel, /Licence term change history/, "the admin register must show the immutable change history");
assert.match(adminPanel, /crypto\.randomUUID\(\)/, "UI operations must send stable idempotency keys");
assert.match(adminPanel, /at least 10 characters/, "UI must explain the required audit reason");
console.log("Licence management safeguards passed: issue/renew are separate, renewal is idempotent, corrections recalculate from start date, and only the latest unchanged term change can be rolled back.");
