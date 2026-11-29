import type { ReactNode } from "react";
import { ApplicationStatusBadge } from "@/components/shared/badges/StatusBadges";
import { Card } from "@/components/ui/Card";
import type { BarberApplication } from "@/domain/types";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "@/utils/persian";
import { formatApplicationHours, formatApplicationTimestamp } from "./format";

export function ApplicationCard({
  application,
  applicantPhone,
  children,
  actions,
}: {
  application: BarberApplication;
  applicantPhone?: string;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const copy = messages.applications;
  return (
    <Card className="min-w-0 space-y-5">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="break-words text-lg font-bold leading-7 text-text-strong">
            {application.name}
          </h2>
          <p className="break-all text-xs text-text-muted" dir="ltr">
            {copy.applicationId}: {toPersianDigits(application.id)}
          </p>
        </div>
        <ApplicationStatusBadge status={application.status} />
      </div>

      {children}

      <dl className="grid gap-3 text-sm sm:grid-cols-2">
        <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
          <dt className="text-xs text-text-muted">{copy.workHours}</dt>
          <dd className="mt-1 font-semibold text-text-strong">
            {formatApplicationHours(
              application.workStartTime,
              application.workEndTime,
            )}
          </dd>
        </div>
        <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
          <dt className="text-xs text-text-muted">{copy.submittedAt}</dt>
          <dd className="mt-1 font-semibold leading-6 text-text-strong">
            <time dateTime={application.submittedAt}>
              {formatApplicationTimestamp(application.submittedAt)}
            </time>
          </dd>
        </div>
        {application.reviewedAt ? (
          <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
            <dt className="text-xs text-text-muted">{copy.reviewedAt}</dt>
            <dd className="mt-1 font-semibold leading-6 text-text-strong">
              <time dateTime={application.reviewedAt}>
                {formatApplicationTimestamp(application.reviewedAt)}
              </time>
            </dd>
          </div>
        ) : null}
        {applicantPhone ? (
          <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
            <dt className="text-xs text-text-muted">
              {messages.admin.applicantPhone}
            </dt>
            <dd
              className="mt-1 break-all font-semibold text-text-strong"
              dir="ltr"
            >
              {toPersianDigits(applicantPhone)}
            </dd>
          </div>
        ) : null}
      </dl>

      {application.reviewNote ? (
        <div className="rounded-2xl bg-indigo-50 p-4">
          <p className="text-xs font-medium text-text-muted">
            {copy.reviewNote}
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-text-body">
            {application.reviewNote}
          </p>
        </div>
      ) : null}

      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </Card>
  );
}
