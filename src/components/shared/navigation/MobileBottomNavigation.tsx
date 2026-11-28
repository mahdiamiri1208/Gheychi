"use client";

import {
  CalendarDays,
  Home,
  LayoutDashboard,
  Scissors,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import type { Role } from "@/domain/types";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { isActivePath, type NavigationItem } from "./types";

const mobileItems: Record<Role, readonly NavigationItem[]> = {
  CUSTOMER: [
    {
      href: routes.customer.dashboard,
      label: messages.nav.customerDashboard,
      icon: <LayoutDashboard className="size-5" />,
    },
    {
      href: routes.barbers,
      label: messages.nav.barbers,
      icon: <Home className="size-5" />,
    },
    {
      href: routes.customer.appointments,
      label: messages.nav.customerAppointments,
      icon: <CalendarDays className="size-5" />,
    },
    {
      href: routes.customer.profile,
      label: messages.nav.customerProfile,
      icon: <UserRound className="size-5" />,
    },
  ],
  BARBER: [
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
      icon: <Scissors className="size-5" />,
    },
    {
      href: routes.barber.profile,
      label: messages.nav.barberProfile,
      icon: <UserRound className="size-5" />,
    },
  ],
  ADMIN: [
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
  ],
};

export interface MobileBottomNavigationProps {
  role: Role;
  activePath: string;
  items?: readonly NavigationItem[];
  className?: string;
}

export function MobileBottomNavigation({
  role,
  activePath,
  items,
  className,
}: MobileBottomNavigationProps) {
  const resolvedItems = items ?? mobileItems[role];
  return (
    <nav
      aria-label={messages.components.navigation.mobile}
      className={cn("fixed inset-x-4 bottom-4 z-40 md:hidden", className)}
    >
      <div className="mx-auto flex max-w-lg items-center gap-1 rounded-full border border-indigo-100 bg-surface/95 p-2 shadow-soft backdrop-blur">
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
                "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-indigo-900 text-white"
                  : "text-text-muted hover:bg-indigo-50 hover:text-indigo-900",
                item.disabled && "pointer-events-none opacity-45",
              )}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span className="max-w-full truncate">{item.label}</span>
              {item.badge ? (
                <span className="sr-only">{item.badge}</span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
