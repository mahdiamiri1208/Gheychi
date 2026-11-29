"use client";

import { CheckCircle2, Clock3, FileClock, Inbox, XCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ApplicationStatusBadge } from "@/components/shared/badges/StatusBadges";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { routes } from "@/config/routes";
import { ApplicationStatus } from "@/domain/types";
import type { AdminBarberApplication } from "@/services/barber-application.service";
import { messages } from "@/messages/fa";
import { formatNumber, toPersianDigits } from "@/utils/persian";
import {
  formatApplicationHours,
  formatApplicationTimestamp,
} from "../applications/format";
import { useAdminApplications } from "./useAdminApplications";

export function AdminDashboardView() {
  const state = useAdminApplications();
  const copy = messages.admin;

  return (
    <div className="space-y-7">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {copy.dashboardTitle}
        </h1>
        <p className="text-sm leading-7 text-text-muted">
          {copy.dashboardDescription}
        </p>
      </header>

      {state.status === "loading" ? <LoadingSkeleton rows={3} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "ready" ? (
        <AdminDashboardContent applications={state.data.applications} />
      ) : null}
    </div>
  );
}

function AdminDashboardContent({
  applications,
}: {
  applications: AdminBarberApplication[];
}) {
  const copy = messages.admin;
  const pending = applications.filter(
    (application) => application.status === ApplicationStatus.PENDING,
  );
  const stats: {
    label: string;
    value: number;
    icon: ReactNode;
  }[] = [
    {
      label: copy.pending,
      value: pending.length,
      icon: <Clock3 aria-hidden="true" />,
    },
    {
      label: copy.approved,
      value: applications.filter(
        (application) => application.status === ApplicationStatus.APPROVED,
      ).length,
      icon: <CheckCircle2 aria-hidden="true" />,
    },
    {
      label: copy.rejected,
      value: applications.filter(
        (application) => application.status === ApplicationStatus.REJECTED,
      ).length,
      icon: <XCircle aria-hidden="true" />,
    },
    {
      label: copy.total,
      value: applications.length,
      icon: <FileClock aria-hidden="true" />,
    },
  ];

  return (
    <>
      <section
        aria-label={copy.dashboardTitle}
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        {stats.map((stat) => (
          <Card key={stat.label} className="min-w-0 space-y-3 p-4">
            <span className="inline-flex size-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700 [&_svg]:size-5">
              {stat.icon}
            </span>
            <p className="text-xs font-medium leading-5 text-text-muted">
              {stat.label}
            </p>
            <p className="text-2xl font-bold tabular-nums text-text-strong">
              {formatNumber(stat.value)}
            </p>
          </Card>
        ))}
      </section>

      <div className="grid min-w-0 gap-6 xl:grid-cols-2">
        <Card className="min-w-0">
          <h2 className="text-lg font-bold text-text-strong">
            {copy.awaitingTitle}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {copy.dashboardDescription}
          </p>
          <div className="mt-5">
            {pending.length ? (
              <ApplicationList applications={pending.slice(0, 5)} />
            ) : (
              <EmptyState
                title={messages.common.emptyTitle}
                description={copy.empty}
                icon={<Inbox aria-hidden="true" className="size-6" />}
              />
            )}
          </div>
        </Card>

        <Card className="min-w-0">
          <h2 className="text-lg font-bold text-text-strong">
            {copy.recentTitle}
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {copy.recentDescription}
          </p>
          <div className="mt-5">
            {applications.length ? (
              <ApplicationList applications={applications.slice(0, 5)} />
            ) : (
              <EmptyState
                title={messages.common.emptyTitle}
                description={copy.empty}
                icon={<Inbox aria-hidden="true" className="size-6" />}
              />
            )}
          </div>
        </Card>
      </div>

      <Button asChild variant="outline" withArrow={false}>
        <Link href={routes.admin.applications}>{copy.viewAll}</Link>
      </Button>
    </>
  );
}

function ApplicationList({
  applications,
}: {
  applications: AdminBarberApplication[];
}) {
  return (
    <ul className="divide-y divide-indigo-100">
      {applications.map((application) => (
        <li key={application.id} className="py-3 first:pt-0 last:pb-0">
          <Link
            href={routes.admin.application(application.id)}
            className="flex min-w-0 items-start justify-between gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="min-w-0 space-y-1">
              <span className="block break-words font-bold text-text-strong">
                {application.name}
              </span>
              <span
                className="block break-all text-xs text-text-muted"
                dir="ltr"
              >
                {toPersianDigits(application.id)}
              </span>
              <span className="block text-xs leading-5 text-text-muted">
                {formatApplicationHours(
                  application.workStartTime,
                  application.workEndTime,
                )}
              </span>
              <time
                dateTime={application.submittedAt}
                className="block text-xs leading-5 text-text-muted"
              >
                {formatApplicationTimestamp(application.submittedAt)}
              </time>
            </span>
            <ApplicationStatusBadge status={application.status} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
