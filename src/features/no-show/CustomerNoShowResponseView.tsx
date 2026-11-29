"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CircleHelp,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { NoShowReviewStatusBadge } from "@/components/shared/badges";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button, Card, notify } from "@/components/ui";
import { routes } from "@/config/routes";
import type { NoShowResponse } from "@/domain/policies";
import { NoShowReviewStatus, type NoShowReport } from "@/domain/types";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { AppointmentRecord } from "@/services/appointment-state";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { isoInTehran } from "@/utils/time";
import { useCustomerAppointment } from "../appointments/useCustomerAppointment";

export interface CustomerNoShowResponseViewProps {
  appointmentId: string;
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
      <dt className="text-xs font-medium leading-5 text-text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold leading-6 text-text-strong">
        {children}
      </dd>
    </div>
  );
}

function formatReportedAt(reportedAt: string) {
  const tehranTime = isoInTehran(new Date(reportedAt));
  return `${formatJalaliDate(tehranTime.slice(0, 10))} · ${toPersianDigits(
    tehranTime.slice(11, 16),
  )}`;
}

function ResponseHeader() {
  return (
    <header className="space-y-3">
      <Link
        href={routes.customer.appointments}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
        {messages.common.back}
      </Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {messages.noShowResponse.title}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.noShowResponse.description}
        </p>
      </div>
    </header>
  );
}

export function CustomerNoShowResponseView({
  appointmentId,
}: CustomerNoShowResponseViewProps) {
  const state = useCustomerAppointment(appointmentId);

  return (
    <div className="space-y-6">
      <ResponseHeader />
      {state.status === "loading" ? <LoadingSkeleton rows={2} /> : null}
      {state.status === "error" ? (
        <ErrorState
          title={messages.customer.loadAppointmentError}
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "notFound" ? (
        <EmptyState
          title={messages.common.notFound}
          description={messages.common.notFoundDescription}
        />
      ) : null}
      {state.status === "denied" ? (
        <EmptyState
          title={messages.common.accessDenied}
          description={messages.customer.ownershipDenied}
        />
      ) : null}
      {state.status === "ready" ? (
        state.data.noShowReport ? (
          <NoShowResponseDetails
            record={state.data.record}
            report={state.data.noShowReport}
          />
        ) : (
          <EmptyState
            title={messages.noShowResponse.reportTitle}
            description={messages.common.emptyDescription}
          />
        )
      ) : null}
    </div>
  );
}

function NoShowResponseDetails({
  record,
  report,
}: {
  record: AppointmentRecord;
  report: NoShowReport;
}) {
  const { appointment } = record;
  const session = useSessionStore((state) => state.session);
  const [action, setAction] = useState<NoShowResponse | null>(null);
  const [pending, setPending] = useState(false);
  const [submissionError, setSubmissionError] = useState<
    keyof typeof messages.errors | null
  >(null);

  const eligibility = session
    ? services.noShowReviews.canRespond({
        reportId: report.id,
        customerUserId: session.userId,
      })
    : null;
  const canRespond = eligibility?.ok === true;
  const blockedMessage =
    report.status === NoShowReviewStatus.NOT_APPLICABLE
      ? messages.noShowResponse.notApplicable
      : eligibility && !eligibility.ok
        ? messages.errors[eligibility.error]
        : null;
  const isConfirm = action === "CONFIRM_ABSENCE";

  const handleSubmit = () => {
    if (!session || !action || pending) return;

    const response = action;
    setPending(true);
    setSubmissionError(null);

    try {
      const result = services.noShowReviews.respond({
        reportId: report.id,
        customerUserId: session.userId,
        response,
      });
      if (!result.ok) {
        setSubmissionError(result.error);
        notify({ title: messages.errors[result.error], tone: "error" });
        return;
      }

      setAction(null);
      notify({
        title:
          response === "CONFIRM_ABSENCE"
            ? messages.noShowResponse.confirmSuccess
            : messages.noShowResponse.disputeSuccess,
      });
    } catch {
      setSubmissionError("INVALID_INPUT");
      notify({ title: messages.errors.INVALID_INPUT, tone: "error" });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(18rem,1fr)]">
      <Card className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-text-muted">
              {messages.components.appointment.reference}
            </p>
            <p
              dir="ltr"
              className="mt-1 w-fit max-w-full break-all rounded-lg bg-indigo-50 px-2 py-1 text-sm font-bold tabular-nums text-text-strong"
            >
              {toPersianDigits(appointment.id)}
            </p>
          </div>
          <NoShowReviewStatusBadge status={report.status} />
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-bold leading-7 text-text-strong">
            {messages.noShowResponse.reportTitle}
          </h2>
          {report.status === NoShowReviewStatus.PENDING_CUSTOMER ? (
            <p
              role="note"
              className="flex items-start gap-2 rounded-2xl bg-warning-soft p-4 text-sm leading-6 text-warning"
            >
              <AlertTriangle
                aria-hidden="true"
                className="mt-1 size-5 shrink-0"
              />
              {messages.noShowResponse.pendingWarning}
            </p>
          ) : null}
        </div>

        <dl className="grid gap-3 sm:grid-cols-2">
          <DetailItem label={messages.customer.barber}>
            {appointment.barberName}
          </DetailItem>
          <DetailItem label={messages.components.appointment.dateAndTime}>
            {formatJalaliDate(appointment.date)}
          </DetailItem>
          <DetailItem label={messages.noShowResponse.scheduledTime}>
            <span dir="ltr" className="tabular-nums">
              {toPersianDigits(appointment.time)} {messages.components.time.to}{" "}
              {toPersianDigits(appointment.endTime)}
            </span>
          </DetailItem>
          <DetailItem label={messages.noShowResponse.reportedAt}>
            <time dateTime={report.reportedAt}>
              {formatReportedAt(report.reportedAt)}
            </time>
          </DetailItem>
          {appointment.expectedArrivalTime ? (
            <DetailItem label={messages.noShowResponse.expectedArrival}>
              <span dir="ltr" className="tabular-nums">
                {toPersianDigits(appointment.expectedArrivalTime)}
              </span>
            </DetailItem>
          ) : null}
        </dl>
      </Card>

      <Card className="h-fit space-y-4">
        <h2 className="text-lg font-bold leading-7 text-text-strong">
          {messages.noShowResponse.title}
        </h2>
        {canRespond ? (
          <>
            <p className="text-sm leading-6 text-text-muted">
              {messages.noShowResponse.description}
            </p>
            <div className="grid gap-3">
              <Button
                type="button"
                variant="danger"
                withArrow={false}
                disabled={pending}
                onClick={() => {
                  setSubmissionError(null);
                  setAction("CONFIRM_ABSENCE");
                }}
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                {messages.noShowResponse.confirm}
              </Button>
              <Button
                type="button"
                variant="outline"
                withArrow={false}
                disabled={pending}
                onClick={() => {
                  setSubmissionError(null);
                  setAction("DISPUTE");
                }}
              >
                <CircleHelp aria-hidden="true" className="size-4" />
                {messages.noShowResponse.dispute}
              </Button>
            </div>
          </>
        ) : blockedMessage ? (
          <p
            role="status"
            className="rounded-2xl bg-surface-soft p-4 text-sm leading-6 text-text-muted"
          >
            {blockedMessage}
          </p>
        ) : null}
      </Card>

      <ConfirmationDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (pending) return;
          if (!open) {
            setAction(null);
            setSubmissionError(null);
          }
        }}
        title={
          isConfirm
            ? messages.noShowResponse.confirmTitle
            : messages.noShowResponse.disputeTitle
        }
        description={
          isConfirm
            ? messages.noShowResponse.confirmDescription
            : messages.noShowResponse.disputeDescription
        }
        confirmLabel={
          isConfirm
            ? messages.noShowResponse.confirm
            : messages.noShowResponse.dispute
        }
        tone={isConfirm ? "danger" : "primary"}
        pending={pending}
        onConfirm={handleSubmit}
      >
        {submissionError ? (
          <p role="alert" className="text-sm leading-6 text-danger">
            {messages.errors[submissionError]}
          </p>
        ) : null}
      </ConfirmationDialog>
    </div>
  );
}
