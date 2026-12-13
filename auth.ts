import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import LinkedIn from "next-auth/providers/linkedin";
import { getDemoModuleAccess, getDemoRoleLabel, isDemoReadOnlyRole } from "@/lib/access-control";
import { getDemoMemberByEmail, query } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { verifyTurnstile } from "@/lib/turnstile";
import { getPlatformRuntimeSettings } from "@/lib/platform-settings";

function validSocialCaptchaProof(value: string | undefined): boolean {
  if (!value || !process.env.AUTH_SECRET) return false;
  const [timestamp, signature] = value.split(".");
  if (!timestamp || !signature || !/^[0-9]{13}$/.test(timestamp)) return false;
  const issuedAt = Number(timestamp);
  if (!Number.isFinite(issuedAt) || issuedAt > Date.now() + 30_000 || Date.now() - issuedAt > 5 * 60_000) return false;
  const expected = createHmac("sha256", process.env.AUTH_SECRET).update(timestamp).digest("base64url");
  const receivedBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length && timingSafeEqual(receivedBytes, expectedBytes);
}

type AuthUser = {
  id: string;
  name: string;
  email: string;
  userType: "demo" | "platform" | "portal" | "sandbox";
  sandboxAccessToken?: string;
  sandboxApiUrl?: string;
  sandboxExpiresAt?: string;
  sandboxMustChangePassword?: boolean;
  companyId?: string;
  companyName?: string;
  roleCode: string;
  platformPermissions?: string[];
};

const providers: any[] = [
  Credentials({
    name: "Email and password",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
      turnstileToken: { label: "Human verification", type: "text" },
    },
    async authorize(credentials, request) {
      const remoteIp =
        request.headers.get("cf-connecting-ip") ||
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        null;
      const runtimeSettings = await getPlatformRuntimeSettings();
      if (!(await verifyTurnstile(credentials?.turnstileToken, remoteIp))) return null;

      const email = String(credentials?.email ?? "").trim().toLowerCase();
      const password = String(credentials?.password ?? "");
      if (!email || !password || password.length > 200) return null;

      const platform = await query<{
        id: string;
        display_name: string;
        email: string;
        password_hash: string;
        role_code: string;
        permissions: string[] | null;
      }>(
        `SELECT id::text, display_name, email, password_hash, role_code, permissions
           FROM platform_users
          WHERE lower(email) = $1 AND is_active = TRUE
          LIMIT 1`,
        [email],
      );
      const platformUser = platform.rows[0];
      if (platformUser && verifyPassword(password, platformUser.password_hash)) {
        await query("UPDATE platform_users SET last_login_at = NOW() WHERE id = $1", [platformUser.id]);
        return {
          id: platformUser.id,
          name: platformUser.display_name,
          email: platformUser.email,
          userType: "platform",
          roleCode: platformUser.role_code,
          platformPermissions: Array.isArray(platformUser.permissions) ? platformUser.permissions : [],
        } satisfies AuthUser;
      }

      if (!runtimeSettings.auth.credentialsEnabled) return null;

      const portal = await query<{
        id: string;
        display_name: string;
        email: string;
        password_hash: string;
        role_code: string;
        company_id: string;
        company_name: string;
      }>(
        `SELECT pu.id::text, pu.display_name, pu.email, pu.password_hash, pu.role_code,
                pc.id::text AS company_id, pc.display_name AS company_name
           FROM portal_users pu
           JOIN platform_companies pc ON pc.id = pu.company_id AND pc.status = 'active'
          WHERE lower(pu.email) = $1 AND pu.is_active = TRUE
          LIMIT 1`,
        [email],
      );
      const portalUser = portal.rows[0];
      if (portalUser && verifyPassword(password, portalUser.password_hash)) {
        await query("UPDATE portal_users SET last_login_at = NOW() WHERE id = $1", [portalUser.id]);
        return {
          id: portalUser.id,
          name: portalUser.display_name,
          email: portalUser.email,
          userType: "portal",
          companyId: portalUser.company_id,
          companyName: portalUser.company_name,
          roleCode: portalUser.role_code,
        } satisfies AuthUser;
      }

      const demo = await query<{
        user_id: string;
        name: string;
        email: string;
        password_hash: string;
        role_code: string;
        company_id: string;
        company_name: string;
      }>(
        `SELECT u.id::text AS user_id, u.name, u.email, u.password_hash,
                cu.role_code, c.id::text AS company_id, c.name AS company_name
           FROM users u
           JOIN company_user cu ON cu.user_id = u.id AND cu.is_active = TRUE
           JOIN companies c ON c.id = cu.company_id AND c.is_active = TRUE AND c.is_demo = TRUE AND c.slug = 'kumul-trade-demo'
          WHERE lower(u.email) = $1 AND u.is_active = TRUE
            AND (cu.access_expires_at IS NULL OR cu.access_expires_at > NOW())
          LIMIT 1`,
        [email],
      );
      const member = demo.rows[0];
      if (!member) return null;

      const adminEmail = (process.env.DEMO_ADMIN_EMAIL || "").trim().toLowerCase();
      const employeeEmail = (process.env.DEMO_EMPLOYEE_EMAIL || "").trim().toLowerCase();
      const accountHash =
        member.email.toLowerCase() === adminEmail ? process.env.DEMO_PASSWORD_HASH :
        member.email.toLowerCase() === employeeEmail ? process.env.DEMO_EMPLOYEE_PASSWORD_HASH :
        undefined;
      if (!verifyPassword(password, member.password_hash) && !verifyPassword(password, accountHash || "")) return null;

      return {
        id: member.user_id,
        name: member.name,
        email: member.email,
        userType: "demo",
        companyId: member.company_id,
        companyName: member.company_name,
        roleCode: member.role_code,
      } satisfies AuthUser;
    },
  }),
  Credentials({
    id: "sandbox",
    name: "ANERP preview sandbox",
    credentials: {
      email: { label: "Sandbox email", type: "email" },
      password: { label: "Sandbox password", type: "password" },
    },
    async authorize(credentials) {
      const apiUrl = (process.env.ANERP_SANDBOX_API_URL || "").replace(/\/+$/, "");
      const email = String(credentials?.email ?? "").trim().toLowerCase();
      const password = String(credentials?.password ?? "");
      if (!apiUrl || !email || !password || password.length > 200) return null;

      try {
        const loginResponse = await fetch(`${apiUrl}/api/v1/sandbox/session`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ email, password }),
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        });
        if (!loginResponse.ok) return null;
        const login = await loginResponse.json() as {
          audience?: string;
          access_token?: string;
        };
        if (login.audience !== "sandbox" || typeof login.access_token !== "string") return null;

        const introspectionResponse = await fetch(`${apiUrl}/api/v1/sandbox/session`, {
          method: "GET",
          headers: { Authorization: `Bearer ${login.access_token}`, Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        });
        if (!introspectionResponse.ok) return null;
        const introspection = await introspectionResponse.json() as {
          active?: boolean;
          audience?: string;
          session?: {
            user_id?: number | string;
            name?: string;
            email?: string;
            company_id?: number | string;
            company_name?: string;
            role_code?: string;
            expires_at?: string;
            must_change_password?: boolean;
          };
        };
        const preview = introspection.session;
        if (introspection.active !== true || introspection.audience !== "sandbox" || !preview?.user_id || !preview.company_id) {
          return null;
        }

        return {
          id: String(preview.user_id),
          name: String(preview.name || email),
          email: String(preview.email || email),
          userType: "sandbox",
          companyId: String(preview.company_id),
          companyName: String(preview.company_name || "ANERP Preview"),
          roleCode: String(preview.role_code || "staff"),
          sandboxAccessToken: login.access_token,
          sandboxApiUrl: apiUrl,
          sandboxExpiresAt: String(preview.expires_at || ""),
          sandboxMustChangePassword: Boolean(preview.must_change_password),
        } satisfies AuthUser;
      } catch {
        return null;
      }
    },
  }),
];

const googleReady = Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET);
const linkedinReady = Boolean(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET);
if (googleReady) providers.push(Google({ clientId: process.env.AUTH_GOOGLE_ID!, clientSecret: process.env.AUTH_GOOGLE_SECRET! }));
if (linkedinReady) providers.push(LinkedIn({ clientId: process.env.AUTH_LINKEDIN_ID!, clientSecret: process.env.AUTH_LINKEDIN_SECRET! }));

export const socialLoginAvailability = { google: googleReady, linkedin: linkedinReady };

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers,
  pages: { signIn: "/signin" },
  session: { strategy: "jwt", maxAge: 24 * 60 * 60 },
  events: {
    async signOut(message) {
      const token = "token" in message ? message.token : null;
      if (token?.userType !== "sandbox") return;
      const accessToken = String(token.sandboxAccessToken || "");
      const apiUrl = String(token.sandboxApiUrl || "").replace(/\/+$/, "");
      if (!accessToken || !apiUrl) return;
      try {
        await fetch(`${apiUrl}/api/v1/sandbox/session`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
          cache: "no-store",
          signal: AbortSignal.timeout(8_000),
        });
      } catch {
        // Local sign-out must still complete; Laravel sessions expire independently.
      }
    },
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "credentials" || account?.provider === "sandbox") {
        const typed = user as AuthUser;
        return typed.userType === "platform" || typed.userType === "portal" || typed.userType === "sandbox" || Boolean(typed.companyId);
      }
      if (account?.provider === "google" || account?.provider === "linkedin") {
        const runtimeSettings = await getPlatformRuntimeSettings();
        if (account.provider === "google" && !runtimeSettings.auth.googleEnabled) return false;
        if (account.provider === "linkedin" && !runtimeSettings.auth.linkedinEnabled) return false;
        if (runtimeSettings.verification.enabled) {
          const cookieStore = await cookies();
          const proof = cookieStore.get("anerp_oauth_captcha")?.value;
          cookieStore.delete("anerp_oauth_captcha");
          if (!validSocialCaptchaProof(proof)) return false;
        }
      }
      if (!user.email) return false;
      const member = await getDemoMemberByEmail(user.email);
      return Boolean(member);
    },
    async jwt({ token, user, account }) {
      if (token.iat && token.userType) {
        try {
          const runtimeSettings = await getPlatformRuntimeSettings();
          if (Date.now() / 1000 - Number(token.iat) > runtimeSettings.auth.sessionMaxAgeHours * 3600) {
            return { expired: true, iat: token.iat } as typeof token;
          }
        } catch {
          // Keep the existing session while the platform settings database is temporarily unavailable.
        }
      }
      if (user && (account?.provider === "credentials" || account?.provider === "sandbox")) {
        const typed = user as AuthUser;
        token.sub = typed.id;
        token.userType = typed.userType;
        token.roleCode = typed.roleCode;
        token.companyId = typed.companyId || "";
        token.companyName = typed.companyName || "";
        token.platformPermissions = typed.platformPermissions || [];
        if (typed.userType === "sandbox") {
          token.sandboxAccessToken = typed.sandboxAccessToken || "";
          token.sandboxApiUrl = typed.sandboxApiUrl || "";
          token.sandboxExpiresAt = typed.sandboxExpiresAt || "";
          token.sandboxMustChangePassword = Boolean(typed.sandboxMustChangePassword);
        }
      } else if (account && account.provider !== "credentials" && account.provider !== "sandbox" && user?.email) {
        const member = await getDemoMemberByEmail(user.email);
        if (member) {
          token.sub = member.user_id;
          token.userType = "demo";
          token.companyId = member.company_id;
          token.companyName = member.company_name;
          token.roleCode = member.role_code;
        }
      }
      if (token.userType === "sandbox") {
        const accessToken = String(token.sandboxAccessToken || "");
        const apiUrl = String(token.sandboxApiUrl || "").replace(/\/+$/, "");
        if (!accessToken || !apiUrl) return { expired: true, iat: token.iat } as typeof token;
        try {
          const response = await fetch(`${apiUrl}/api/v1/sandbox/session`, {
            method: "GET",
            headers: { Authorization: `Bearer ${accessToken}`, Accept: "application/json" },
            cache: "no-store",
            signal: AbortSignal.timeout(8_000),
          });
          if (!response.ok) return { expired: true, iat: token.iat } as typeof token;
          const result = await response.json() as {
            active?: boolean;
            audience?: string;
            session?: {
              user_id?: number | string;
              name?: string;
              email?: string;
              company_id?: number | string;
              company_name?: string;
              role_code?: string;
              expires_at?: string;
              must_change_password?: boolean;
            };
          };
          const preview = result.session;
          if (result.active !== true || result.audience !== "sandbox" || !preview?.user_id || !preview.company_id) {
            return { expired: true, iat: token.iat } as typeof token;
          }
          token.sub = String(preview.user_id);
          token.companyId = String(preview.company_id);
          token.companyName = String(preview.company_name || token.companyName || "ANERP Preview");
          token.roleCode = String(preview.role_code || token.roleCode || "staff");
          token.sandboxExpiresAt = String(preview.expires_at || "");
          token.sandboxMustChangePassword = Boolean(preview.must_change_password);
        } catch {
          // Fail closed: a preview session is valid only while Laravel can verify it.
          return { expired: true, iat: token.iat } as typeof token;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if ((token as any).expired === true) {
          session.user.id = "";
          session.user.isDemo = false;
          session.user.readOnly = false;
          session.user.isPlatformUser = false;
          session.user.isPortalUser = false;
          session.user.isSandboxUser = false;
          session.user.mustChangePassword = false;
          session.user.sandboxSessionExpiresAt = "";
          session.user.platformPermissions = [];
          return session;
        }
        const roleCode = String(token.roleCode ?? "viewer");
        const userType = String(token.userType ?? "demo");
        session.user.id = String(token.sub ?? "");
        session.user.sessionIssuedAt = Number(token.iat ?? 0);
        session.user.companyId = String(token.companyId ?? "");
        session.user.companyName = String(token.companyName ?? "");
        session.user.roleCode = roleCode;
        session.user.roleLabel = userType === "platform"
          ? roleCode === "super_admin" ? "Platform super admin" : "Platform sub-admin"
          : userType === "portal" || userType === "sandbox" ? roleCode.replaceAll("_", " ") : getDemoRoleLabel(roleCode);
        session.user.moduleAccess = userType === "demo" ? getDemoModuleAccess(roleCode) : [];
        session.user.isDemo = userType === "demo";
        session.user.readOnly = userType === "demo" ? isDemoReadOnlyRole(roleCode) : false;
        session.user.isPlatformUser = userType === "platform";
        session.user.isPortalUser = userType === "portal";
        session.user.isSandboxUser = userType === "sandbox";
        session.user.mustChangePassword = userType === "sandbox" && Boolean(token.sandboxMustChangePassword);
        session.user.sandboxSessionExpiresAt = userType === "sandbox" ? String(token.sandboxExpiresAt || "") : "";
        session.user.platformPermissions = Array.isArray(token.platformPermissions) ? token.platformPermissions as string[] : [];
      }
      return session;
    },
  },
});
