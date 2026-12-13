import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPortalUser } from "@/lib/platform-auth";
import { getIndustryBlueprint } from "@/lib/anerp-api/client";
import type { AnERPIndustryBlueprint } from "@/types/anerp-api";

export const dynamic = "force-dynamic";

export default async function BlueprintDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const user = await getPortalUser();
  if (!user) redirect("/portal/signin?returnTo=%2Fportal%2Fblueprints");
  const { code } = await params;

  let blueprint: AnERPIndustryBlueprint;
  try {
    blueprint = await getIndustryBlueprint(code);
  } catch {
    notFound();
  }

  const departments = blueprint.organization.nodes.filter((node) => node.type === "department");
  const sites = blueprint.organization.nodes.filter((node) => ["branch", "retail_store", "warehouse"].includes(node.type));

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/portal/blueprints" className="text-sm font-medium text-blue-700 hover:text-blue-800">← All blueprints</Link>
      <div className="mt-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-gray-200 sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-blue-600">{blueprint.industry} · {blueprint.company_size}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-gray-950">{blueprint.name}</h1>
        <p className="mt-3 max-w-2xl text-sm text-gray-600">This versioned blueprint is served by ANERP. The web portal displays the structure but does not compile it or determine permissions.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Departments</p><p className="mt-1 text-2xl font-semibold">{departments.length}</p></div>
          <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Sites & warehouses</p><p className="mt-1 text-2xl font-semibold">{sites.length}</p></div>
          <div className="rounded-xl bg-gray-50 p-4"><p className="text-xs text-gray-500">Enabled modules</p><p className="mt-1 text-2xl font-semibold">{blueprint.modules.length}</p></div>
        </div>
        <h2 className="mt-8 text-lg font-semibold text-gray-950">Starter departments</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {departments.map((node) => <li key={node.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">{node.label ?? node.id}</li>)}
        </ul>
        <div className="mt-8 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">
          Organization editing, sandbox provisioning and preview credentials are delivered by the next provisioning milestone. No sandbox or tenant has been created by viewing this page.
        </div>
      </div>
    </main>
  );
}
