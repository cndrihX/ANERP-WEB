import { auth } from "@/auth";
import type { Session } from "next-auth";
import { query } from "@/lib/db";

export type PlatformPermission =
  | "companies.read"
  | "companies.manage"
  | "licenses.read"
  | "licenses.manage"
  | "plans.manage"
  | "payments.read"
  | "payments.review"
  | "tickets.read"
  | "tickets.reply"
  | "tickets.assign"
  | "tickets.time"
  | "team.manage"
  | "audit.read";

export async function getPlatformUser(permission?: PlatformPermission) {
  const session = await auth();
  const user = session?.user;
  if (!user?.isPlatformUser) return null;
  if (user.roleCode === "super_admin") return user;
  const permissions = user.platformPermissions || [];
  if (!permission || permissions.includes(permission)) return user;
  return null;
}

export async function getPortalUser() {
  const session = await auth();
  const user = session?.user;
  if (!user?.isPortalUser || !user.id || !user.companyId) return null;

  // A JWT is only an identity hint. Re-check current membership, company status,
  // and role on every portal request so disabled users/companies lose access
  // without waiting for the session cookie to expire.
  const membership = await query<{
    id: string;
    company_id: string;
    display_name: string;
    email: string;
    role_code: string;
    updated_at: Date|string;
  }>(
    `SELECT pu.id::text,pu.company_id::text,pu.display_name,pu.email,pu.role_code,pu.updated_at
       FROM portal_users pu
       JOIN platform_companies pc ON pc.id=pu.company_id
      WHERE pu.id=$1 AND pu.company_id=$2
        AND pu.is_active=TRUE AND pc.status='active'
      LIMIT 1`,
    [user.id,user.companyId],
  );
  const current = membership.rows[0];
  if (!current) return null;
  const sessionIssuedAt = Number(user.sessionIssuedAt||0)*1000;
  const accountUpdatedAt=current.updated_at instanceof Date?current.updated_at.getTime():new Date(current.updated_at).getTime();
  if (sessionIssuedAt>0 && accountUpdatedAt>sessionIssuedAt+5000) return null;
  return {
    ...user,
    id: current.id,
    companyId: current.company_id,
    name: current.display_name,
    email: current.email,
    roleCode: current.role_code,
    isPortalUser: true,
  };
}

export function isPlatformSessionUser(user: Session["user"] | undefined): boolean {
  return Boolean(user?.isPlatformUser && user.id);
}
