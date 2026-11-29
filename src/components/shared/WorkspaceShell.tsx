"use client";

import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/brand/Logo";
import {
  AdminSidebar,
  BarberSidebar,
  CustomerSidebar,
  MobileBottomNavigation,
  UserAccountMenu,
  WorkspaceSwitcher,
  type WorkspaceOption,
} from "@/components/shared";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

const roleHome = {
  CUSTOMER: routes.customer.dashboard,
  BARBER: routes.barber.dashboard,
  ADMIN: routes.admin.dashboard,
} as const;

const roleProfile = {
  CUSTOMER: routes.customer.profile,
  BARBER: routes.barber.profile,
  ADMIN: routes.admin.dashboard,
} as const;

export function WorkspaceShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const session = useSessionStore((state) => state.session);
  const signOut = useSessionStore((state) => state.signOut);
  const database = useDemoDatabaseStore((state) => state.database);

  if (!session) return null;
  const user = database.users.find(
    (candidate) => candidate.id === session.userId,
  );
  const customer = database.customers.find(
    (candidate) => candidate.userId === session.userId,
  );
  const barber = database.barbers.find(
    (candidate) => candidate.userId === session.userId,
  );
  const name =
    role === "CUSTOMER"
      ? customer?.name
      : role === "BARBER"
        ? barber?.name
        : messages.foundation.adminName;
  const roleLabel =
    role === "CUSTOMER"
      ? messages.nav.customer
      : role === "BARBER"
        ? messages.nav.barber
        : messages.nav.admin;
  const workspaces: WorkspaceOption[] =
    session.activeSessionRoles.map((workspaceRole) => ({
      role: workspaceRole,
      href: roleHome[workspaceRole],
      label:
        workspaceRole === "CUSTOMER"
          ? messages.nav.customer
          : workspaceRole === "BARBER"
            ? messages.nav.barber
            : messages.nav.admin,
    })) ?? [];
  const accountMenu = (
    <UserAccountMenu
      name={name ?? user?.phone ?? messages.foundation.account}
      phone={user?.phone}
      roleLabel={roleLabel}
      profileHref={roleProfile[role]}
      onLogout={() => {
        signOut();
        router.push(routes.home);
      }}
    />
  );
  const switcher =
    workspaces.length > 1 ? (
      <>
        <WorkspaceSwitcher
          workspaces={workspaces}
          activeRole={role}
          onSelect={(nextRole) => router.push(roleHome[nextRole])}
          compact
          className="sm:hidden"
        />
        <WorkspaceSwitcher
          workspaces={workspaces}
          activeRole={role}
          onSelect={(nextRole) => router.push(roleHome[nextRole])}
          className="hidden sm:block"
        />
      </>
    ) : null;

  return (
    <div className="min-h-screen bg-indigo-50">
      <div className="container-page flex gap-6 py-4 sm:py-6">
        {role === "CUSTOMER" ? (
          <CustomerSidebar
            activePath={pathname}
            headerSlot={switcher}
            footerSlot={accountMenu}
          />
        ) : role === "BARBER" ? (
          <BarberSidebar
            activePath={pathname}
            headerSlot={switcher}
            footerSlot={accountMenu}
          />
        ) : (
          <AdminSidebar
            activePath={pathname}
            headerSlot={switcher}
            footerSlot={accountMenu}
          />
        )}
        <div className="min-w-0 flex-1">
          <header className="mb-5 flex items-center justify-between gap-3 rounded-3xl border border-indigo-100 bg-surface p-3 shadow-soft sm:mb-7 sm:p-4 lg:hidden">
            <Logo href={roleHome[role]} priority />
            <div className="flex min-w-0 items-center gap-2">
              {switcher}
              {accountMenu}
            </div>
          </header>
          <main id="main-content" className="pb-28 md:pb-8">
            {children}
          </main>
        </div>
      </div>
      <MobileBottomNavigation role={role} activePath={pathname} />
    </div>
  );
}
