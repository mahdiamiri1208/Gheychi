"use client";

import {
  ArrowLeft,
  CalendarDays,
  CircleUserRound,
  FileClock,
  Scissors,
  Search,
  TicketCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { AppointmentCard } from "@/components/shared/cards/AppointmentCard";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import {
  useCustomerDashboard,
  type DashboardActionKind,
} from "./useCustomerDashboard";

const actionIcons: Record<DashboardActionKind, LucideIcon> = {
  noShow: TriangleAlert,
  claim: TicketCheck,
  confirmation: FileClock,
  application: Scissors,
};

const quickActions = [
  {
    label: messages.common.findBarber,
    href: routes.barbers,
    icon: Search,
  },
  {
    label: messages.nav.customerAppointments,
    href: routes.customer.appointments,
    icon: CalendarDays,
  },
  {
    label: messages.common.claims,
    href: routes.customer.claims,
    icon: TicketCheck,
  },
  {
    label: messages.nav.customerProfile,
    href: routes.customer.profile,
    icon: CircleUserRound,
  },
  {
    label: messages.customer.becomeBarber,
    href: routes.customer.becomeABarber,
    icon: Scissors,
  },
] as const;

function DashboardSkeleton() {
  return (
    <div className="space-y-7">
      <Card className="border-0 bg-indigo-950 p-6 text-white sm:p-8">
        <Skeleton className="h-4 w-28 bg-white/15" />
        <Skeleton className="mt-4 h-9 w-2/3 bg-white/20" />
        <Skeleton className="mt-3 h-4 w-3/4 bg-white/15" />
        <Skeleton className="mt-7 h-12 w-full rounded-full bg-white/20 sm:w-64" />
      </Card>
      <LoadingSkeleton rows={2} />
    </div>
  );
}

export function CustomerDashboard() {
  const { hydrated, state, retry } = useCustomerDashboard();

  if (!hydrated || !state) return <DashboardSkeleton />;

  if (state.status === "error") {
    return (
      <div>
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.error === "PROFILE_REQUIRED" ? undefined : retry}
        />
        {state.error === "PROFILE_REQUIRED" ? (
          <Button
            asChild
            variant="outline"
            className="mt-4 w-full sm:w-auto"
            withArrow={false}
          >
            <Link href={routes.customer.profile}>
              {messages.nav.customerProfile}
            </Link>
          </Button>
        ) : null}
      </div>
    );
  }

  const { customer, nextAppointment, upcoming, actions } = state.data;

  return (
    <div className="space-y-8">
      <section
        aria-labelledby="dashboard-welcome"
        className="relative overflow-hidden rounded-3xl bg-indigo-950 p-6 text-white shadow-soft sm:p-8"
      >
        <div
          aria-hidden="true"
          className="absolute -end-16 -top-20 size-56 rounded-full bg-indigo-700/35 blur-3xl"
        />
        <div className="relative max-w-2xl">
          <p className="break-words text-sm font-semibold text-indigo-200">
            {messages.customer.greeting}
            {messages.common.comma} {customer.name}
          </p>
          <h1
            id="dashboard-welcome"
            className="mt-3 text-2xl font-bold leading-9 text-white sm:text-3xl"
          >
            {messages.customer.greetingDescription}
          </h1>
          <Button
            asChild
            variant="secondary"
            size="lg"
            className="mt-7 w-full sm:w-auto"
          >
            <Link href={routes.barbers}>
              {messages.customer.quickBook}
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
        </div>
      </section>

      <section aria-labelledby="next-appointment-title" className="space-y-4">
        <div>
          <h2 id="next-appointment-title" className="text-xl font-bold">
            {messages.customer.nextAppointment}
          </h2>
        </div>
        {nextAppointment ? (
          <AppointmentCard
            appointment={nextAppointment}
            href={routes.customer.appointment(nextAppointment.id)}
          />
        ) : (
          <EmptyState
            title={messages.customer.noNextAppointment}
            description={messages.customer.noNextAppointmentDescription}
            icon={<CalendarDays aria-hidden="true" className="size-6" />}
            action={
              <Button asChild withArrow={false}>
                <Link href={routes.barbers}>{messages.customer.quickBook}</Link>
              </Button>
            }
          />
        )}
      </section>

      {actions.length > 0 ? (
        <section aria-labelledby="action-required-title" className="space-y-4">
          <h2 id="action-required-title" className="text-xl font-bold">
            {messages.customer.actionRequired}
          </h2>
          <div className="grid gap-3 xl:grid-cols-2">
            {actions.map((action) => {
              const Icon = actionIcons[action.kind];
              return (
                <Card
                  key={action.id}
                  className="flex flex-wrap items-center gap-4 border-warning/20 bg-warning-soft/40"
                >
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-warning">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-text-strong">
                      {action.label}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-text-muted">
                      {action.description}
                    </p>
                  </div>
                  <Button asChild variant="outline" size="sm" withArrow={false}>
                    <Link href={action.href}>
                      {messages.common.viewDetails}
                    </Link>
                  </Button>
                </Card>
              );
            })}
          </div>
        </section>
      ) : null}

      {upcoming.length > 0 ? (
        <section aria-labelledby="upcoming-title" className="space-y-4">
          <div>
            <h2 id="upcoming-title" className="text-xl font-bold">
              {messages.customer.upcomingTitle}
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              {messages.customer.upcomingDescription}
            </p>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-4 2xl:grid-cols-2">
            {upcoming.map((appointment) => (
              <AppointmentCard
                key={appointment.id}
                appointment={appointment}
                href={routes.customer.appointment(appointment.id)}
              />
            ))}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="quick-actions-title" className="space-y-4">
        <h2 id="quick-actions-title" className="text-xl font-bold">
          {messages.customer.quickActions}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className={cn(
                  "surface-card flex min-h-28 flex-col items-center justify-center gap-3 p-4 text-center transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-900">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="text-sm font-semibold leading-6 text-text-strong">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
