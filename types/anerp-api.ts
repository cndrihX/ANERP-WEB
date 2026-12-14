export type AnERPBlueprintNode = {
  id: string;
  type: string;
  label?: string;
  data?: Record<string, unknown>;
};

export type AnERPBlueprintEdge = {
  id?: string;
  source: string;
  target: string;
  type: string;
};

export type AnERPIndustryBlueprint = {
  schema_version: "1.0";
  blueprint_code: string;
  name: string;
  industry: string;
  company_size: "small" | "medium" | "large";
  employee_band?: { min: number; max: number | null };
  country: "PG";
  defaults: { currency: "PGK"; timezone: "Pacific/Port_Moresby" };
  modules: string[];
  organization: { nodes: AnERPBlueprintNode[]; edges: AnERPBlueprintEdge[] };
  statutory_profile: Record<string, unknown>;
};

export type AnERPBlueprintCatalogueResponse = {
  schema_version: "1.0";
  count: number;
  blueprints: AnERPIndustryBlueprint[];
};

export type AnERPBlueprintValidationResponse = {
  valid: boolean;
  errors: Array<{ code: string; message: string }>;
};
