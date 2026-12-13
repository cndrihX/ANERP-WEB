import { createHash, createHmac, randomUUID } from "node:crypto";

export type SandboxProvisioningInput = {
  name: string;
  slug?: string;
  ttl_days?: number;
  admin_name?: string;
  graph?: { nodes: unknown[]; edges: unknown[] };
};

export async function provisionOvaSandbox(
  input: SandboxProvisioningInput,
  portalSubject: string,
  portalCompanyRef: string,
): Promise<{ status: number; body: unknown }> {
  const apiUrl = (process.env.ANERP_SANDBOX_API_URL || "").replace(/\/+$/, "");
  const secret = process.env.ANERP_PORTAL_PROVISIONING_SECRET || "";
  if (!apiUrl || secret.length < 32) {
    return { status: 503, body: { error: "ANERP sandbox provisioning is not configured." } };
  }

  const payload = {
    name: input.name,
    ...(input.slug ? { slug: input.slug } : {}),
    ...(typeof input.ttl_days === "number" ? { ttl_days: input.ttl_days } : {}),
    ...(input.admin_name ? { admin_name: input.admin_name } : {}),
    ...(input.graph ? { graph: input.graph } : {}),
    portal_subject: portalSubject,
    portal_company_ref: portalCompanyRef,
  };
  const rawBody = JSON.stringify(payload);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const requestId = randomUUID();
  const bodyHash = createHash("sha256").update(rawBody).digest("hex");
  const signature = createHmac("sha256", secret)
    .update(\`\${timestamp}\n\${requestId}\n\${bodyHash}\`)
    .digest("hex");

  try {
    const response = await fetch(\`\${apiUrl}/api/v1/sandbox/provision\`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-ANERP-Timestamp": timestamp,
        "X-ANERP-Request-Id": requestId,
        "X-ANERP-Signature": signature,
      },
      body: rawBody,
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const text = await response.text();
    let body: unknown;
    try { body = JSON.parse(text); } catch { body = { message: text.slice(0, 2000) }; }
    return { status: response.status, body };
  } catch {
    return { status: 502, body: { error: "Could not reach the ANERP OVA provisioning endpoint." } };
  }
}
