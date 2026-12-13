import "server-only";

import type {
  AnERPBlueprintCatalogueResponse,
  AnERPIndustryBlueprint,
} from "@/types/anerp-api";

function apiBaseUrl(): string {
  const value = process.env.ANERP_API_BASE_URL?.trim();
  if (!value) throw new Error("ANERP_API_BASE_URL is not configured.");
  return value.replace(/\/+$/, "");
}

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${apiBaseUrl()}${path}`, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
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
