"use client";

import { Inbox } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ApplicationStatusBadge } from "@/components/shared/badges/StatusBadges";
import {
  ResponsiveDataTable,
  type DataTableColumn,
} from "@/components/shared/forms/ResponsiveDataTable";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { routes } from "@/config/routes";
import { ApplicationStatus } from "@/domain/types";
import { messages } from "@/messages/fa";
import type { AdminBarberApplication } from "@/services/barber-application.service";
import { toPersianDigits } from "@/utils/persian";
import {
  formatApplicationHours,
  formatApplicationTimestamp,
} from "../applications/format";
import { ApplicationReviewActions } from "./ApplicationReviewActions";
import { useAdminApplications } from "./useAdminApplications";

export function AdminApplicationsView() {
  const state = useAdminApplications();
  const [status, setStatus] = useState<ApplicationStatus | "ALL">("ALL");
  const copy = messages.admin;
  const applications = useMemo(
    () =>
      state.status === "ready"
        ? state.data.applications.filter(
            (application) => status === "ALL" || application.status === status,
          )
        : [],
    [state, status],
  );

  const columns: DataTableColumn<AdminBarberApplication>[] = [
    {
      key: "id",
      header: messages.applications.applicationId,
      cell: (application) => (
        <span className="break-all text-xs" dir="ltr">
          {toPersianDigits(application.id)}
        </span>
      ),
    },
    {
      key: "userId",
      header: copy.applicantId,
      cell: (application) => (
        <span className="break-all text-xs" dir="ltr">
          {toPersianDigits(application.userId)}
        </span>
      ),
    },
    {
      key: "name",
      header: copy.requestedName,
      cell: (application) => (
        <span className="break-words font-bold text-text-strong">
          {application.name}
        </span>
      ),
    },
    {
      key: "phone",
      header: copy.applicantPhone,
      cell: (application) => (
        <span className="whitespace-nowrap" dir="ltr">
          {toPersianDigits(application.applicantPhone)}
        </span>
      ),
    },
    {
      key: "hours",
      header: copy.requestedHours,
      cell: (application) =>
        formatApplicationHours(
          application.workStartTime,
          application.workEndTime,
        ),
    },
    {
      key: "submittedAt",
      header: messages.applications.submittedAt,
      cell: (application) => (
        <time dateTime={application.submittedAt}>
          {formatApplicationTimestamp(application.submittedAt)}
        </time>
      ),
    },
    {
      key: "reviewedAt",
      header: messages.applications.reviewedAt,
      cell: (application) =>
        application.reviewedAt ? (
          <time dateTime={application.reviewedAt}>
            {formatApplicationTimestamp(application.reviewedAt)}
          </time>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      header: messages.barber.appointments.status,
      cell: (application) => (
        <ApplicationStatusBadge status={application.status} />
      ),
    },
    {
      key: "actions",
      header: copy.actions,
      cell: (application) => (
        <div className="flex min-w-56 flex-col items-start gap-2">
          <Button asChild size="sm" variant="ghost" withArrow={false}>
            <Link href={routes.admin.application(application.id)}>
              {messages.common.viewDetails}
            </Link>
          </Button>
          <ApplicationReviewActions application={application} compact />
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {copy.applicationsTitle}
        </h1>
        <p className="text-sm leading-7 text-text-muted">
          {copy.applicationsDescription}
        </p>
      </header>

      {state.status === "loading" ? <LoadingSkeleton rows={4} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "ready" ? (
        <>
          <Card>
            <Select
              label={copy.statusFilter}
              value={status}
              onValueChange={(value) =>
                setStatus(value as ApplicationStatus | "ALL")
              }
              options={[
                { value: "ALL", label: copy.all },
                ...Object.values(ApplicationStatus).map((value) => ({
                  value,
                  label: messages.statuses.application[value],
                })),
              ]}
              containerClassName="max-w-sm"
            />
          </Card>

          <ResponsiveDataTable
            data={applications}
            columns={columns}
            getRowId={(application) => application.id}
            caption={copy.applicationsTitle}
            emptyState={
              <EmptyState
                title={copy.empty}
                description={copy.applicationsDescription}
                icon={<Inbox aria-hidden="true" className="size-6" />}
                action={
                  <Button
                    type="button"
                    variant="outline"
                    withArrow={false}
                    onClick={() => setStatus("ALL")}
                  >
                    {messages.common.clearFilters}
                  </Button>
                }
              />
            }
            renderMobileCard={(application) => (
              <div className="min-w-0 space-y-4">
                <div className="flex min-w-0 items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-words font-bold text-text-strong">
                      {application.name}
                    </h2>
                    <p
                      className="mt-1 break-all text-xs text-text-muted"
                      dir="ltr"
                    >
                      {toPersianDigits(application.id)}
                    </p>
                  </div>
                  <ApplicationStatusBadge status={application.status} />
                </div>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="min-w-0">
                    <dt className="text-xs text-text-muted">
                      {copy.applicantId}
                    </dt>
                    <dd className="mt-1 break-all" dir="ltr">
                      {toPersianDigits(application.userId)}
                    </dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-text-muted">
                      {copy.applicantPhone}
                    </dt>
                    <dd className="mt-1 break-all" dir="ltr">
                      {toPersianDigits(application.applicantPhone)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">
                      {copy.requestedHours}
                    </dt>
                    <dd className="mt-1 font-semibold">
                      {formatApplicationHours(
                        application.workStartTime,
                        application.workEndTime,
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-text-muted">
                      {messages.applications.submittedAt}
                    </dt>
                    <dd className="mt-1 leading-6">
                      {formatApplicationTimestamp(application.submittedAt)}
                    </dd>
                  </div>
                  {application.reviewedAt ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-text-muted">
                        {messages.applications.reviewedAt}
                      </dt>
                      <dd className="mt-1 leading-6">
                        {formatApplicationTimestamp(application.reviewedAt)}
                      </dd>
                    </div>
                  ) : null}
                </dl>
                <Button asChild variant="outline" size="sm" withArrow={false}>
                  <Link href={routes.admin.application(application.id)}>
                    {copy.review}
                  </Link>
                </Button>
                <ApplicationReviewActions application={application} compact />
              </div>
            )}
          />
        </>
      ) : null}
    </div>
  );
}
