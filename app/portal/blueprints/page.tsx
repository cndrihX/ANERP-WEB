import Link from "next/link";
import { redirect } from "next/navigation";
import { getPortalUser } from "@/lib/platform-auth";
import { getIndustryBlueprints } from "@/lib/anerp-api/client";
import type { AnERPIndustryBlueprint } from "@/types/anerp-api";

export const dynamic = "force-dynamic";
export const metadata = { title: "PNG Industry Blueprints" };

const industryLabels: Record<string, string> = {
  technology: "Technology",
  mining: "Mining",
  healthcare: "Hospital & Healthcare",
  retail: "Retail",
  distribution: "Distribution & Supplier",
  manufacturing: "Manufacturing & Production",
  media: "Media",
  law: "Law",
  government: "Government & Statutory",
  blank_canvas: "Blank Canvas",
};

export default async function IndustryBlueprintsPage({
  searchParams,
}: {
  searchParams: Promise<{ industry?: string; size?: "small" | "medium" | "large" }>;
}) {
  const user = await getPortalUser();
  if (!user) redirect("/portal/signin?returnTo=%2Fportal%2Fblueprints");

  const params = await searchParams;
  let blueprints: AnERPIndustryBlueprint[] = [];
  let apiError = "";
  try {
    const result = await getIndustryBlueprints({
      industry: params.industry,
      companySize: params.size,
    });
    blueprints = result.blueprints;
  } catch (error) {
    apiError = error instanceof Error ? error.message : "Unable to load ANERP blueprints.";
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">Company setup</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-950">PNG industry blueprints</h1>
          <p className="mt-2 max-w-2xl text-sm text-gray-600">
            Choose a starting structure for your organization. Department labels and hierarchy are starting defaults;
            permissions remain capability-based and are enforced by ANERP.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/portal/blueprints/propose" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
            Create a commercial proposal
          </Link>
          <Link href="/portal" className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50">
            Back to portal
          </Link>
        </div>
      </div>

      <form className="mb-6 flex flex-wrap gap-3 rounded-xl bg-gray-50 p-4" action="/portal/blueprints">
        <label className="text-sm text-gray-700">
          Industry
          <select name="industry" defaultValue={params.industry ?? ""} className="mt-1 block min-w-48 rounded-lg border-gray-300 bg-white text-sm">
            <option value="">All industries</option>
            {Object.entries(industryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="text-sm text-gray-700">
          Company size
          <select name="size" defaultValue={params.size ?? ""} className="mt-1 block min-w-40 rounded-lg border-gray-300 bg-white text-sm">
            <option value="">All sizes</option>
            <option value="small">Small · 1–14 staff</option>
            <option value="medium">Medium · 15–150 staff</option>
            <option value="large">Large · 150+ staff</option>
          </select>
        </label>
        <button className="self-end rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">Apply filters</button>
      </form>

      {apiError ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {apiError} Check the server-side ANERP_API_BASE_URL configuration.
        </div>
      ) : blueprints.length === 0 ? (
        <div className="rounded-xl bg-gray-50 p-8 text-center text-sm text-gray-600">No matching blueprints were returned by ANERP.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {blueprints.map((blueprint) => {
            const departmentCount = blueprint.organization.nodes.filter((node) => node.type === "department").length;
            return (
              <article key={blueprint.blueprint_code} className="flex flex-col rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-200">
                <div className="flex items-start justify-between gap-3">
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">{blueprint.company_size}</span>
                  <span className="text-xs text-gray-500">{blueprint.country} · {blueprint.defaults.currency}</span>
                </div>
                <h2 className="mt-4 text-lg font-semibold text-gray-950">{blueprint.name}</h2>
                <p className="mt-1 text-sm text-gray-500">{industryLabels[blueprint.industry] ?? blueprint.industry}</p>
                <div className="mt-4 flex flex-wrap gap-2 text-xs text-gray-600">
                  <span className="rounded-md bg-gray-100 px-2 py-1">{departmentCount} starter departments</span>
                  <span className="rounded-md bg-gray-100 px-2 py-1">{blueprint.modules.length} modules</span>
                  <span className="rounded-md bg-gray-100 px-2 py-1">{blueprint.organization.nodes.length} org nodes</span>
                </div>
                <Link href={`/portal/blueprints/${encodeURIComponent(blueprint.blueprint_code)}`} className="mt-6 inline-flex items-center justify-center rounded-lg bg-gray-950 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-800">
                  Review blueprint
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
