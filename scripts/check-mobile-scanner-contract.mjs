import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const login = read("app/api/mobile/v1/demo/scanner/login/route.ts");
const api = read("app/api/mobile/v1/demo/scanner/route.ts");
const throttle = read("sql/migrations/2026_12_12_000010_demo_mobile_scanner_login_throttle.sql");
const idem = read("sql/migrations/2026_12_12_000009_demo_scanner_mobile_auth.sql");

for (const [name, pattern] of [
  ["HMAC token signing", /createHmac\(["']sha256/],
  ["AUTH_SECRET minimum length", /length < 32/],
  ["password verification", /verifyPassword\(password, member\.password_hash\)/],
  ["demo tenant slug restriction", /kumul-trade-demo/],
  ["scanner permission check", /inventory\.barcode\.manage/],
  ["rate limit persistence", /demo_mobile_scanner_login_attempts/],
  ["HTTP 429 lockout", /status: 429/],
]) assert.match(login, pattern, `missing login security control: ${name}`);

for (const [name, pattern] of [
  ["bearer signature constant-time comparison", /timingSafeEqual/],
  ["active membership revalidation", /cu\.is_active=TRUE/],
  ["membership expiry revalidation", /access_expires_at/],
  ["demo company restriction", /c\.slug='kumul-trade-demo'/],
  ["per-request barcode permission", /inventory\.barcode\.manage/],
  ["idempotency pre-read", /idempotency_key=\$3/],
  ["race-safe idempotency conflict handling", /ON CONFLICT[\s\S]*DO NOTHING[\s\S]*duplicate = await query/],
  ["session ownership restriction", /s\.created_by=\$4/],
]) assert.match(api, pattern, `missing API security control: ${name}`);

assert.match(throttle, /throttle_key CHAR\(64\) PRIMARY KEY/);
assert.match(throttle, /Contains no raw email or IP address/);
assert.match(idem, /idempotency_key/);
console.log("Mobile scanner contract checks passed.");
