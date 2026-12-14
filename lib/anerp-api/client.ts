import "server-only";

import { isIP } from "node:net";
import type {
  AnERPBlueprintCatalogueResponse,
  AnERPBlueprintValidationResponse,
  AnERPIndustryBlueprint,
} from "@/types/anerp-api";

function apiBaseUrl(): string {
  const value = process.env.ANERP_API_BASE_URL?.trim();
  if (!value) throw new Error("ANERP_API_BASE_URL is not configured.");

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("ANERP_API_BASE_URL must be a valid HTTPS origin.");
  }

  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    (url.pathname !== "/" && url.pathname !== "") ||
    url.hostname === "localhost" ||
    url.hostname.endsWith(".localhost") ||
    isIP(url.hostname)
  ) {
    throw new Error("ANERP_API_BASE_URL must be a public HTTPS origin without credentials, path, query or fragment.");
  }

  return url.origin;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Accept", "application/json");
  if (init?.body) headers.set("Content-Type", "application/json");

  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
  });

  if (!response.ok) {
    throw new Error(`ANERP API request failed with HTTP ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function getIndustryBlueprints(filters?: {
  industry?: string;
  companySize?: "small" | "medium" | "large";
}): Promise<AnERPBlueprintCatalogueResponse> {
  const params = new URLSearchParams();
  if (filters?.industry) params.set("industry", filters.industry);
  if (filters?.companySize) params.set("company_size", filters.companySize);
  const suffix = params.size ? `?${params.toString()}` : "";
  return request<AnERPBlueprintCatalogueResponse>(`/api/v1/blueprints${suffix}`);
}

export async function getIndustryBlueprint(code: string): Promise<AnERPIndustryBlueprint> {
  const safeCode = encodeURIComponent(code);
  const response = await request<{ schema_version: "1.0"; blueprint: AnERPIndustryBlueprint }>(
    `/api/v1/blueprints/${safeCode}`,
  );
  return response.blueprint;
}

export async function validateIndustryBlueprint(
  blueprint: AnERPIndustryBlueprint,
): Promise<AnERPBlueprintValidationResponse> {
  return request<AnERPBlueprintValidationResponse>("/api/v1/blueprints/validate", {
    method: "POST",
    body: JSON.stringify({ blueprint }),
  });
}
