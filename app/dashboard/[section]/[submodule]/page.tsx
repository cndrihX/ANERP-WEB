import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { DemoModuleView } from "@/components/DemoModuleView";
import { getDemoModuleData } from "@/lib/dashboard-data";
import { canViewDemoSectionSensitiveData, getDemoModule, getDemoSubmodule, hasDemoPermission, isDemoReadOnlyRole } from "@/lib/access-control";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

export default async function DashboardSubmodulePage({
  params,
}: {
  params: Promise<{ section: string; submodule: string }>;
}) {
  const { section, submodule: submoduleKey } = await params;
  const module = getDemoModule(section);
  const submodule = getDemoSubmodule(section, submoduleKey);
  if (!module || !submodule) notFound();

  const session = await auth();
  if (!session?.user?.companyId || !session.user.isDemo) redirect("/demo/signin");

  const roleCode = session.user.roleCode || "viewer";
  const allowed = submodule.viewPermissions.every((permission) => hasDemoPermission(roleCode, permission));
  if (!allowed) redirect("/dashboard/access?restricted=1");

  const data = await getDemoModuleData(session.user.companyId, submodule.dataSection, roleCode, submodule.key);
  return (
    <DashboardShell
      companyName={session.user.companyName || "Synthetic demo company"}
      userName={session.user.name || session.user.email || "Demo user"}
      roleCode={roleCode}
    >
      <DemoModuleView
        data={{
          ...data,
          title: submodule.label,
          description: submodule.description,
        }}
        roleCode={roleCode}
        submodulePath={`${section}/${submodule.key}`}
        sensitiveFieldsVisible={canViewDemoSectionSensitiveData(roleCode, submodule.dataSection)}
        moduleKey={section}
        submoduleKey={submodule.key}
        readOnly={isDemoReadOnlyRole(roleCode)}
      />
    </DashboardShell>
  );
}
