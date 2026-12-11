import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardShell } from "@/components/DashboardShell";
import { DemoModuleView } from "@/components/DemoModuleView";
import { getDemoModuleData } from "@/lib/dashboard-data";
import { canViewDemoSectionSensitiveData, getDemoModuleAccess, isDemoModuleKey, isDemoReadOnlyRole } from "@/lib/access-control";

export const dynamic = "force-dynamic";
export const preferredRegion = "syd1";

export default async function DashboardSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isDemoModuleKey(section)) notFound();

  const session = await auth();
  if (!session?.user?.companyId) redirect("/signin");

  const roleCode = session.user.roleCode || "viewer";
  const allowed = getDemoModuleAccess(roleCode);
  if (!allowed.includes(section)) redirect("/dashboard/access?restricted=1");

  const actionSubmodule = section === "hr" && roleCode === "employee_self_service"
    ? "leave"
    : ({ finance: "overview", payroll: "runs", sales: "orders", procurement: "orders", hr: "people", inventory: "products" } as Record<string, string>)[section] || "overview";
  const data = await getDemoModuleData(session.user.companyId, section, roleCode);
  return (
    <DashboardShell
      companyName={session.user.companyName}
      userName={session.user.name || session.user.email || "Demo user"}
      roleCode={roleCode}
    >
      <DemoModuleView data={data} roleCode={roleCode} sensitiveFieldsVisible={canViewDemoSectionSensitiveData(roleCode, section)} moduleKey={section} submoduleKey={actionSubmodule} readOnly={isDemoReadOnlyRole(roleCode)} />
    </DashboardShell>
  );
}
