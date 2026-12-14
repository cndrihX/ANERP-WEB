import { Pool, type QueryResult, type QueryResultRow } from "pg";

const globalForAnERP = globalThis as typeof globalThis & { anerpPool?: Pool };

export function normalizeDatabaseConnectionString(value: string): string {
  try {
    const url = new URL(value);
    if (url.hostname.endsWith(".neon.tech")) {
      const sslMode = url.searchParams.get("sslmode")?.toLowerCase();
      if (!sslMode || ["prefer", "require", "verify-ca"].includes(sslMode)) {
        url.searchParams.set("sslmode", "verify-full");
      }
      return url.toString();
    }
  } catch {
    // Leave non-URL or driver-specific connection strings unchanged; pg will
    // report the original configuration error with its normal diagnostics.
  }
  return value;
}

function createPool(): Pool {
  const configuredConnectionString = process.env.DATABASE_URL;
  if (!configuredConnectionString) throw new Error("DATABASE_URL is not configured.");
  const connectionString = normalizeDatabaseConnectionString(configuredConnectionString);
  return new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    statement_timeout: 8_000,
    ssl: connectionString.includes(".neon.tech")
      ? { rejectUnauthorized: true }
      : undefined,
    allowExitOnIdle: true,
  });
}

export const db = globalForAnERP.anerpPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForAnERP.anerpPool = db;

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  values: unknown[] = [],
): Promise<QueryResult<T>> {
  return db.query<T>(text, values as any[]);
}

export function demoCompanySlug() {
  return process.env.DEMO_COMPANY_SLUG || "kumul-trade-demo";
}

export async function getDemoMemberByEmail(email: string) {
  const result = await query<{
    user_id: string;
    name: string;
    email: string;
    role_code: string;
    company_id: string;
    company_name: string;
  }>(
    `SELECT u.id::text AS user_id, u.name, u.email, cu.role_code,
            c.id::text AS company_id, c.name AS company_name
       FROM users u
       JOIN company_user cu ON cu.user_id = u.id AND cu.is_active = TRUE
       JOIN companies c ON c.id = cu.company_id AND c.is_active = TRUE AND c.is_demo = TRUE
      WHERE lower(u.email) = lower($1) AND u.is_active = TRUE
        AND (cu.access_expires_at IS NULL OR cu.access_expires_at > NOW())
      ORDER BY c.id
      LIMIT 1`,
    [email],
  );
  return result.rows[0] ?? null;
}