"use client";

import {
  CalendarDays,
  CalendarPlus,
  Clock3,
  FileClock,
  Scissors,
  TimerOff,
  UserCheck,
  UserX,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { AppointmentStatusBadge } from "@/components/shared/badges/StatusBadges";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { buildBarberDashboard } from "@/services/barber-workspace.service";
import { toPersianDigits } from "@/utils/persian";
import {
  BarberAppointmentFacts,
  BarberAppointmentIdentity,
  BarberAppointmentLink,
  BarberPageHeader,
} from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

export function BarberDashboardView() {
  const { data, now } = useBarberWorkspace();
  const dashboard = buildBarberDashboard(data, now);
  const copy = messages.barber.dashboard;
  const stats: { label: string; value: number; icon: ReactNode }[] = [
    {
      label: copy.todayTotal,
      value: dashboard.todayAppointments.length,
      icon: <CalendarDays />,
    },
    {
      label: copy.upcoming,
      value: dashboard.upcomingAppointments.length,
      icon: <Clock3 />,
    },
    { label: copy.arrived, value: dashboard.arrivedCount, icon: <UserCheck /> },
    {
      label: copy.completed,
      value: dashboard.completedCount,
      icon: <FileClock />,
    },
    { label: copy.cancelled, value: dashboard.cancelledCount, icon: <UserX /> },
    { label: copy.noShow, value: dashboard.noShowCount, icon: <TimerOff /> },
  ];
  const quickActions = [
    {
      href: routes.barber.newAppointment,
      label: copy.manualBooking,
      icon: <CalendarPlus />,
    },
    {
      href: routes.barber.calendar,
      label: copy.manageCalendar,
      icon: <CalendarDays />,
    },
    {
      href: routes.barber.services,
      label: copy.manageServices,
      icon: <Scissors />,
    },
    {
      href: `${routes.barber.blockedTimes}?create=1`,
      label: copy.blockTime,
      icon: <TimerOff />,
    },
  ];

  return (
    <div className="space-y-7">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button asChild>
            <Link href={routes.barber.newAppointment}>
              {copy.manualBooking}
            </Link>
          </Button>
        }
      />

      {data.services.length === 0 ? (
        <EmptyState
          title={copy.onboardingTitle}
          description={copy.onboardingDescription}
          icon={<Scissors aria-hidden="true" className="size-6" />}
          action={
            <Button asChild withArrow={false}>
              <Link href={routes.barber.services}>{copy.manageServices}</Link>
            </Button>
          }
        />
      ) : null}

      <section
        aria-label={copy.title}
        className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6"
      >
        {stats.map((stat) => (
          <Card key={stat.label} className="space-y-3 p-4">
            <span
              aria-hidden="true"
              className="inline-flex size-9 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 [&_svg]:size-4"
            >
              {stat.icon}
            </span>
            <p className="text-xs font-medium leading-5 text-text-muted">
              {stat.label}
            </p>
            <p className="text-2xl font-bold tabular-nums text-text-strong">
              {toPersianDigits(stat.value)}
            </p>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{copy.timeline}</CardTitle>
            <p className="text-sm text-text-muted">
              {copy.timelineDescription}
            </p>
          </CardHeader>
          <CardContent>
            {dashboard.todayAppointments.length ? (
              <ol className="space-y-3">
                {dashboard.todayAppointments.map((entry) => (
                  <li
                    key={entry.appointment.id}
                    className="rounded-2xl border border-indigo-100 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <BarberAppointmentIdentity
                        entry={entry}
                        href={routes.barber.appointment(entry.appointment.id)}
                      />
                      <AppointmentStatusBadge
                        status={entry.appointment.status}
                      />
                    </div>
                    <div className="mt-3">
                      <BarberAppointmentFacts entry={entry} />
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                title={copy.emptyTimeline}
                description={copy.description}
              />
            )}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{copy.nextAppointment}</CardTitle>
            </CardHeader>
            <CardContent>
              {dashboard.nextAppointment ? (
                <div className="space-y-4">
                  <BarberAppointmentIdentity
                    entry={dashboard.nextAppointment}
                  />
                  <BarberAppointmentFacts entry={dashboard.nextAppointment} />
                  <BarberAppointmentLink entry={dashboard.nextAppointment} />
                </div>
              ) : (
                <p className="text-sm leading-6 text-text-muted">
                  {copy.noNextAppointment}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.workingHours}</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center gap-3 text-sm">
              <Clock3 aria-hidden="true" className="size-5 text-indigo-600" />
              {dashboard.todaySchedule ? (
                <span dir="ltr" className="tabular-nums">
                  {toPersianDigits(dashboard.todaySchedule.startTime)} تا{" "}
                  {toPersianDigits(dashboard.todaySchedule.endTime)}
                </span>
              ) : (
                <span className="text-text-muted">{copy.closed}</span>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{copy.delays}</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard.delayedAppointments.length ? (
              <ul className="space-y-3">
                {dashboard.delayedAppointments.map((entry) => (
                  <li
                    key={entry.appointment.id}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-warning-soft p-3 text-sm text-warning"
                  >
                    <span className="truncate">
                      {entry.appointment.customerName ??
                        entry.appointment.guestName}
                    </span>
                    <span className="shrink-0 font-bold">
                      {toPersianDigits(entry.appointment.delayMinutes)}{" "}
                      {messages.formatting.minute}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-text-muted">{copy.noDelays}</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{copy.quickActions}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            {quickActions.map((action) => (
              <Link
                key={action.href}
                href={action.href}
                className="flex min-h-12 items-center gap-3 rounded-2xl border border-indigo-100 px-4 text-sm font-semibold text-indigo-900 hover:bg-indigo-50"
              >
                <span
                  aria-hidden="true"
                  className="text-indigo-600 [&_svg]:size-5"
                >
                  {action.icon}
                </span>
                {action.label}
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
