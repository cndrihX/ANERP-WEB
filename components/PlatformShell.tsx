"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Building2,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileKey,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from "lucide-react";

type PlatformNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  admin: boolean;
};

type PlatformNavSection = {
  label: string;
  items: PlatformNavItem[];
};

const navSections: PlatformNavSection[] = [
  {
    label: "Workspace",
    items: [
      { href: "/platform", label: "Overview", icon: LayoutDashboard, admin: true },
      { href: "/platform/companies", label: "Companies", icon: Building2, admin: true },
      { href: "/platform/evaluation", label: "Evaluation access", icon: ClipboardList, admin: true },
    ],
  },
  {
    label: "Subscriptions",
    items: [
      { href: "/platform/licenses", label: "Licences", icon: FileKey, admin: true },
      { href: "/platform/payments", label: "Payments", icon: CreditCard, admin: true },
    ],
  },
  {
    label: "Commercial",
    items: [
      { href: "/platform/commercial-proposals", label: "Blueprint proposals", icon: ClipboardList, admin: true },
      { href: "/platform/plans", label: "Plans & rates", icon: Settings, admin: true },
    ],
  },
  {
    label: "Administration",
    items: [
      { href: "/platform/support", label: "Support tickets", icon: LifeBuoy, admin: false },
      { href: "/platform/team", label: "Sub-admins", icon: Users, admin: true },
      { href: "/platform/settings", label: "System settings", icon: Settings, admin: true },
    ],
  },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || (href !== "/platform" && pathname.startsWith(href + "/"));
}

export function PlatformShell({ children, roleCode }: { children: React.ReactNode; roleCode: string }) {
  const pathname = usePathname() || "/platform";
  const [mobileOpen, setMobileOpen] = useState(false);
  const isAdmin = roleCode === "super_admin";
  const roleLabel = isAdmin ? "Super administrator" : "Support sub-admin";
  const visibleSections = navSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => isAdmin || !item.admin),
    }))
    .filter((section) => section.items.length > 0);
  const activeItem = visibleSections.flatMap((section) => section.items).find((item) => isActivePath(pathname, item.href));
  const currentLabel = activeItem?.label ?? "Platform console";

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-[72px] items-center gap-3 border-b border-slate-100 px-5">
        <Image src="/anerplogo.svg" alt="ANERP" width={36} height={36} priority className="h-9 w-9 shrink-0 object-contain" />
        <div className="min-w-0">
          <div className="font-semibold tracking-tight text-slate-900">ANERP</div>
          <div className="truncate text-[10px] font-medium uppercase tracking-[.15em] text-slate-400">Business platform</div>
        </div>
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="ml-auto rounded-lg p-2 text-slate-400 !shadow-none hover:bg-slate-100 hover:!shadow-none active:!shadow-none focus:outline-none focus:!shadow-none focus-visible:!shadow-none focus-visible:ring-0 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="px-4 pt-5">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-[.14em] text-slate-400">Workspace</div>
          <div className="mt-1 truncate text-sm font-semibold text-slate-800">Platform management</div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-blue-600">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            {isAdmin ? "Full platform access" : "Support access"}
          </div>
        </div>
      </div>

      <nav aria-label="Platform navigation" className="soft-scrollbar mt-6 flex-1 space-y-1 overflow-y-auto px-3 pb-4">
        {visibleSections.map((section) => (
          <section key={section.label} className="mb-4">
            <div className="px-3 pb-2 pt-2 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">
              {section.label}
            </div>
            <div className="space-y-1">
              {section.items.map(({ href, label, icon: Icon }) => {
                const active = isActivePath(pathname, href);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={"flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition " + (
                      active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    <Icon className={"h-[17px] w-[17px] shrink-0 " + (active ? "text-blue-600" : "text-slate-400")} />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {active && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-blue-500" />}
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-4">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <div className="dashboard-avatar grid h-9 w-9 shrink-0 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
            {isAdmin ? "SA" : "SU"}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-slate-800">Platform user</div>
            <div className="text-[10px] text-slate-400">{roleLabel}</div>
          </div>
          <button
            type="button"
            onClick={() => void signOut({ callbackUrl: "/" })}
            title="Sign out"
            aria-label="Sign out"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-slate-600 !shadow-none transition hover:bg-slate-100 hover:text-slate-900 hover:!shadow-none active:!shadow-none focus:!shadow-none focus-visible:!shadow-none"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="platform-root min-h-screen bg-[#070809] text-white">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[270px] border-r border-slate-200/80 bg-white lg:block">
        {sidebar}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-slate-950/35"
          />
          <aside className="absolute inset-y-0 left-0 w-[310px] bg-white shadow-2xl">
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-[270px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              data-toolbar-control
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="rounded-xl p-2 text-slate-500 !shadow-none hover:bg-slate-100 hover:!shadow-none active:!shadow-none focus:!shadow-none focus-visible:!shadow-none focus-visible:ring-0 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 lg:hidden">
              <Image src="/anerplogo.svg" alt="ANERP" width={26} height={26} priority className="h-[26px] w-[26px] shrink-0 object-contain" />
              <span className="text-xs font-semibold tracking-tight text-slate-800">ANERP</span>
              <span className="h-4 w-px bg-slate-200" />
              <span className="truncate text-xs font-semibold text-slate-700">{currentLabel}</span>
            </div>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <Building2 className="h-4 w-4" />
              Platform workspace
              <span>/</span>
              <span className="truncate font-medium text-slate-700">{currentLabel}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 rounded-full bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700 sm:flex">
              {roleLabel}
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div className="flex items-center gap-2 rounded-full p-1.5 text-xs font-semibold text-slate-700">
              <div className="dashboard-avatar grid h-8 w-8 shrink-0 place-items-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                {isAdmin ? "SA" : "SU"}
              </div>
              <span className="hidden sm:block">Platform user</span>
            </div>
          </div>
        </header>

        <main className="mx-auto min-w-0 max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
