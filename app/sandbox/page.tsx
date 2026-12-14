import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SandboxDashboardPage() {
  const session = await auth();
  if (!session?.user?.isSandboxUser) redirect("/sandbox/signin");
  if (session.user.mustChangePassword) redirect("/sandbox/change-password");

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-12">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">ANERP preview workspace</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">{session.user.companyName}</h1>
          <p className="mt-2 text-sm text-slate-600">Signed in as {session.user.name || session.user.email} · {session.user.roleLabel}</p>
        </div>
        <form action={async () => { "use server"; await signOut({ redirectTo: "/sandbox/signin" }); }}>
          <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Sign out</button>
        </form>
      </header>
      <section className="mt-10 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        <h2 className="text-lg font-semibold text-slate-950">Preview session</h2>
        <p className="mt-2 text-sm text-slate-600">This is an isolated preview identity. It is not a synthetic demo account or a live-company account.</p>
        <p className="mt-4 text-sm text-slate-600">Session expiry: {session.user.sandboxSessionExpiresAt || "Managed by ANERP"}</p>
      </section>
    </main>
  );
}
