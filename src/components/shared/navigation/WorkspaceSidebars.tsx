import {
  CalendarDays,
  FileClock,
  Home,
  LayoutDashboard,
  Scissors,
  Settings2,
  ShieldCheck,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Role } from "@/domain/types";
import { Logo } from "@/components/brand/Logo";
import { Badge } from "@/components/ui/Badge";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { isActivePath, type NavigationItem } from "./types";

const customerItems: readonly NavigationItem[] = [
  {
    href: routes.customer.dashboard,
    label: messages.nav.customerDashboard,
    icon: <LayoutDashboard className="size-5" />,
  },
  {
    href: routes.barbers,
    label: messages.common.findBarber,
    icon: <Home className="size-5" />,
  },
  {
    href: routes.customer.appointments,
    label: messages.nav.customerAppointments,
    icon: <CalendarDays className="size-5" />,
  },
  {
    href: routes.customer.claims,
    label: messages.nav.customerClaims,
    icon: <FileClock className="size-5" />,
  },
  {
    href: routes.customer.applications,
    label: messages.nav.customerApplications,
    icon: <Scissors className="size-5" />,
  },
  {
    href: routes.customer.profile,
    label: messages.nav.customerProfile,
    icon: <UserRound className="size-5" />,
  },
];

const barberItems: readonly NavigationItem[] = [
  {
    href: routes.barber.dashboard,
    label: messages.nav.barberDashboard,
    icon: <LayoutDashboard className="size-5" />,
  },
  {
    href: routes.barber.calendar,
    label: messages.nav.barberCalendar,
    icon: <CalendarDays className="size-5" />,
  },
  {
    href: routes.barber.appointments,
    label: messages.nav.barberAppointments,
    icon: <FileClock className="size-5" />,
  },
  {
    href: routes.barber.services,
    label: messages.nav.barberServices,
    icon: <Scissors className="size-5" />,
  },
  {
    href: routes.barber.schedule,
    label: messages.nav.barberSchedule,
    icon: <Settings2 className="size-5" />,
  },
  {
    href: routes.barber.blockedTimes,
    label: messages.nav.barberBlockedTimes,
    icon: <CalendarDays className="size-5" />,
  },
  {
    href: routes.barber.profile,
    label: messages.nav.barberProfile,
    icon: <UserRound className="size-5" />,
  },
];

const adminItems: readonly NavigationItem[] = [
  {
    href: routes.admin.dashboard,
    label: messages.nav.adminDashboard,
    icon: <LayoutDashboard className="size-5" />,
  },
  {
    href: routes.admin.applications,
    label: messages.nav.adminApplications,
    icon: <UsersRound className="size-5" />,
  },
];

export interface WorkspaceSidebarProps {
  role: Role;
  items?: readonly NavigationItem[];
  activePath?: string;
  headerSlot?: ReactNode;
  footerSlot?: ReactNode;
  className?: string;
}

export function WorkspaceSidebar({
  role,
  items,
  activePath,
  headerSlot,
  footerSlot,
  className,
}: WorkspaceSidebarProps) {
  const resolvedItems =
    items ??
    (role === "CUSTOMER"
      ? customerItems
      : role === "BARBER"
        ? barberItems
        : adminItems);
  const roleLabel =
    role === "CUSTOMER"
      ? messages.nav.customer
      : role === "BARBER"
        ? messages.nav.barber
        : messages.nav.admin;

  return (
    <aside className={cn("hidden w-72 shrink-0 lg:block", className)}>
      <div className="sticky top-6 space-y-6 rounded-3xl border border-indigo-100 bg-surface p-4 shadow-soft">
        <Logo href={resolvedItems[0]?.href ?? routes.home} priority />
        {headerSlot}
        <nav
          aria-label={messages.components.navigation.workspace}
          className="space-y-1"
        >
          {resolvedItems.map((item) => {
            const active = isActivePath(activePath, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                aria-disabled={item.disabled || undefined}
                tabIndex={item.disabled ? -1 : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-2xl px-3 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  active
                    ? "bg-indigo-900 text-white shadow-sm"
                    : "text-text-body hover:bg-indigo-50 hover:text-indigo-900",
                  item.disabled && "pointer-events-none opacity-45",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "shrink-0",
                    active ? "text-indigo-100" : "text-indigo-500",
                  )}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.badge ? (
                  <span className="shrink-0">{item.badge}</span>
                ) : null}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center justify-between gap-2 border-t border-indigo-100 pt-4">
          <Badge variant="brand">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            {roleLabel}
          </Badge>
        </div>
        {footerSlot}
      </div>
    </aside>
  );
}

export interface CustomerSidebarProps extends Omit<
  WorkspaceSidebarProps,
  "role"
> {
  role?: Role;
}

export function CustomerSidebar({
  role = "CUSTOMER",
  ...props
}: CustomerSidebarProps) {
  return <WorkspaceSidebar role={role} {...props} />;
}

export function BarberSidebar({
  role = "BARBER",
  ...props
}: Omit<WorkspaceSidebarProps, "role"> & { role?: Role }) {
  return <WorkspaceSidebar role={role} {...props} />;
}

export function AdminSidebar({
  role = "ADMIN",
  ...props
}: Omit<WorkspaceSidebarProps, "role"> & { role?: Role }) {
  return <WorkspaceSidebar role={role} {...props} />;
}
