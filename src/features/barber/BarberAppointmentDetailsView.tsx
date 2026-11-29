"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  Star,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  AppointmentStatusBadge,
  ConfirmationStatusBadge,
  NoShowReviewStatusBadge,
} from "@/components/shared/badges/StatusBadges";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { DelayDialog } from "@/components/shared/dialogs/DelayDialog";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { notify } from "@/components/ui/Toast";
import { appConfig } from "@/config/app";
import { policy } from "@/config/policy";
import { routes } from "@/config/routes";
import { resolveNoShowDeadline } from "@/domain/policies";
import { messages } from "@/messages/fa";
import { RatingDialog } from "@/features/ratings/RatingDialog";
import { services } from "@/services/client";
import type { DomainErrorCode } from "@/domain/result";
import { AppointmentStatus } from "@/domain/types";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";
import { AppointmentLifecycle } from "@/features/appointments/AppointmentLifecycle";
import {
  BarberAppointmentFacts,
  BarberAppointmentIdentity,
  BarberOriginBadge,
  BarberPageHeader,
} from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

type PendingAction = "arrived" | "completed" | "cancelled" | "noShow" | null;

function displayStoredTime(value: string): string {
  const time = value.length > 5 ? value.slice(11, 16) : value;
  return toPersianDigits(time);
}

export function BarberAppointmentDetailsView({
  appointmentId,
}: {
  appointmentId: string;
}) {
  const { data, now, refresh } = useBarberWorkspace();
  const entry = data.appointments.find(
    (candidate) => candidate.appointment.id === appointmentId,
  );
  const [action, setAction] = useState<PendingAction>(null);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const [delayOpen, setDelayOpen] = useState(false);
  const [delayPending, setDelayPending] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const copy = messages.barber.details;

  if (!entry) {
    return (
      <EmptyState
        title={messages.common.notFound}
        description={messages.common.notFoundDescription}
      />
    );
  }

  const appointment = entry.appointment;
  const phone = appointment.customerPhone ?? appointment.guestPhone;
  const internalState = entry.internalState;
  const noShowReportResult = services.noShowReviews.getByAppointmentId(
    appointment.id,
  );
  const noShowReport = noShowReportResult.ok ? noShowReportResult.value : null;
  const noShowDeadline = internalState
    ? resolveNoShowDeadline(appointment, internalState)
    : null;
  const canMarkNoShow = Boolean(
    noShowDeadline &&
    appointment.status === AppointmentStatus.BOOKED &&
    now.getTime() >= new Date(noShowDeadline).getTime(),
  );
  const ratingEligibility =
    appointment.status === AppointmentStatus.COMPLETED
      ? services.ratings.eligibility({
          appointmentId: appointment.id,
          raterId: data.barber.userId,
          raterType: "BARBER",
        })
      : null;
  const runAction = () => {
    if (pending || !action) return;
    if (action === "cancelled" && !reason.trim()) {
      setError("CANCELLATION_REASON_REQUIRED");
      return;
    }
    setPending(true);
    setError(null);
    const result =
      action === "arrived"
        ? services.appointmentLifecycle.markArrived(
            appointment.id,
            undefined,
            data.barber.id,
          )
        : action === "completed"
          ? services.appointmentLifecycle.complete(
              appointment.id,
              data.barber.id,
            )
          : action === "noShow"
            ? services.noShowReviews.markNoShow({
                appointmentId: appointment.id,
                reportingBarberId: data.barber.id,
                reportId: `report-${appointment.id}`,
              })
            : services.appointmentCancellation.cancel({
                appointmentId: appointment.id,
                actor: "BARBER",
                barberId: data.barber.id,
                reason: reason.trim(),
              });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    notify({
      title:
        action === "arrived"
          ? copy.arrivedSuccess
          : action === "completed"
            ? copy.completeSuccess
            : action === "noShow"
              ? copy.noShowSuccess
              : copy.cancellationSuccess,
    });
    setAction(null);
    setReason("");
    refresh();
  };

  const submitDelay = (delayMinutes: number) => {
    if (delayPending) return;
    setDelayPending(true);
    const result = services.appointmentDelay.applyDelay(
      { appointmentId: appointment.id, barberId: data.barber.id },
      delayMinutes,
    );
    setDelayPending(false);
    if (!result.ok) {
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    setDelayOpen(false);
    notify({ title: messages.delay.success });
    refresh();
  };

  const removeDelay = () => {
    if (delayPending) return;
    setDelayPending(true);
    const result = services.appointmentDelay.removeDelay({
      appointmentId: appointment.id,
      barberId: data.barber.id,
    });
    setDelayPending(false);
    if (!result.ok) {
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    setDelayOpen(false);
    notify({ title: messages.delay.removedSuccess });
    refresh();
  };

  const facts = [
    {
      label: messages.barber.appointments.id,
      value: toPersianDigits(appointment.id),
      ltr: true,
    },
    {
      label: messages.barber.appointments.person,
      value:
        appointment.customerName ??
        appointment.guestName ??
        messages.components.navigation.guest,
    },
    {
      label: messages.barber.appointments.service,
      value: appointment.serviceName,
    },
    {
      label: messages.barber.appointments.date,
      value: formatJalaliDate(appointment.date),
    },
    {
      label: messages.barber.appointments.start,
      value: toPersianDigits(appointment.time),
      ltr: true,
    },
    {
      label: messages.barber.appointments.end,
      value: toPersianDigits(appointment.endTime),
      ltr: true,
    },
    {
      label: messages.components.cards.duration,
      value: formatDuration(appointment.durationMinutes),
    },
    {
      label: messages.barber.appointments.contactPhone,
      value: phone ? toPersianDigits(phone) : "—",
      ltr: Boolean(phone),
    },
    {
      label: messages.barber.appointments.delay,
      value: `${toPersianDigits(appointment.delayMinutes)} ${messages.formatting.minute}`,
    },
    {
      label: messages.components.appointment.expectedArrival,
      value: appointment.expectedArrivalTime
        ? displayStoredTime(appointment.expectedArrivalTime)
        : "—",
      ltr: Boolean(appointment.expectedArrivalTime),
    },
  ];

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={appointment.serviceName}
        actions={
          <Button asChild variant="outline" withArrow={false}>
            <Link href={routes.barber.appointments}>
              <ArrowRight aria-hidden="true" className="size-4" />
              {messages.common.back}
            </Link>
          </Button>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <BarberAppointmentIdentity entry={entry} />
                <AppointmentStatusBadge status={appointment.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-5">
              <BarberAppointmentFacts entry={entry} />
              <dl className="grid gap-4 sm:grid-cols-2">
                {facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="rounded-2xl bg-indigo-50 p-3"
                  >
                    <dt className="text-xs font-medium text-text-muted">
                      {fact.label}
                    </dt>
                    <dd
                      dir={fact.ltr ? "ltr" : undefined}
                      className={`mt-1 text-sm font-semibold text-text-strong ${fact.ltr ? "text-start tabular-nums" : ""}`}
                    >
                      {fact.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{copy.information}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-text-muted">
                  {messages.barber.appointments.source}
                </span>
                <BarberOriginBadge entry={entry} />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-text-muted">
                  {messages.barber.appointments.acceptance}
                </span>
                <span
                  className={
                    appointment.customerAccepted
                      ? "text-success"
                      : "text-text-muted"
                  }
                >
                  {appointment.customerAccepted
                    ? messages.barber.appointments.accepted
                    : messages.barber.appointments.notAccepted}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-sm font-semibold text-text-muted">
                  {messages.barber.appointments.confirmation}
                </span>
                <ConfirmationStatusBadge
                  status={appointment.confirmationStatus}
                />
              </div>
              {appointment.cancellationNote ? (
                <div className="rounded-2xl bg-danger-soft p-4 text-danger">
                  <p className="text-xs font-bold">{copy.cancelledByBarber}</p>
                  <p className="mt-2 text-sm leading-6">
                    {appointment.cancellationNote}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {internalState && internalState.delayHistory.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle>{messages.delay.historyTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <ol className="space-y-3">
                  {internalState.delayHistory.map((entry, index) => (
                    <li
                      key={`${entry.at}-${index}`}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-surface-soft p-3 text-sm"
                    >
                      <span className="font-semibold text-text-strong">
                        {entry.action === "ANNOUNCED"
                          ? messages.delay.announced
                          : entry.action === "UPDATED"
                            ? messages.delay.updated
                            : messages.delay.removed}
                      </span>
                      <span className="text-text-muted">
                        {toPersianDigits(entry.delayMinutes)}{" "}
                        {messages.formatting.minute}
                      </span>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          ) : null}
        </div>

        <div className="space-y-6">
          <Card>
            <AppointmentLifecycle status={appointment.status} />
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{messages.barber.appointments.actions}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2">
              {appointment.status === AppointmentStatus.BOOKED ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    withArrow={false}
                    onClick={() => {
                      setError(null);
                      setAction("arrived");
                    }}
                  >
                    <UserCheck aria-hidden="true" className="size-4" />
                    {copy.markArrived}
                  </Button>
                  {internalState ? (
                    <Button
                      type="button"
                      variant="outline"
                      withArrow={false}
                      onClick={() => setDelayOpen(true)}
                    >
                      <Clock3 aria-hidden="true" className="size-4" />
                      {copy.delay}
                    </Button>
                  ) : null}
                  {canMarkNoShow ? (
                    <Button
                      type="button"
                      variant="outline"
                      withArrow={false}
                      onClick={() => {
                        setError(null);
                        setAction("noShow");
                      }}
                    >
                      <Clock3 aria-hidden="true" className="size-4" />
                      {copy.markNoShow}
                    </Button>
                  ) : noShowDeadline ? (
                    <p className="rounded-2xl bg-surface-soft p-3 text-xs leading-5 text-text-muted">
                      {copy.noShowDeadline}:{" "}
                      <bdi dir="ltr" className="tabular-nums">
                        {toPersianDigits(
                          new Intl.DateTimeFormat("en-GB", {
                            timeZone: appConfig.timeZone,
                            hour: "2-digit",
                            minute: "2-digit",
                            hourCycle: "h23",
                          }).format(new Date(noShowDeadline)),
                        )}
                      </bdi>
                    </p>
                  ) : null}
                  <Button
                    type="button"
                    variant="danger"
                    withArrow={false}
                    onClick={() => {
                      setError(null);
                      setReason("");
                      setAction("cancelled");
                    }}
                  >
                    <XCircle aria-hidden="true" className="size-4" />
                    {copy.cancel}
                  </Button>
                </>
              ) : appointment.status === AppointmentStatus.ARRIVED ? (
                <Button
                  type="button"
                  withArrow={false}
                  onClick={() => {
                    setError(null);
                    setAction("completed");
                  }}
                >
                  <CheckCircle2 aria-hidden="true" className="size-4" />
                  {copy.complete}
                </Button>
              ) : appointment.status === AppointmentStatus.COMPLETED ? (
                ratingEligibility?.ok ? (
                  <Button
                    type="button"
                    withArrow={false}
                    onClick={() => setRatingOpen(true)}
                  >
                    <Star aria-hidden="true" className="size-4" />
                    {copy.rateCustomer}
                  </Button>
                ) : ratingEligibility ? (
                  <p className="text-sm leading-6 text-text-muted">
                    {messages.errors[ratingEligibility.error]}
                  </p>
                ) : null
              ) : appointment.status === AppointmentStatus.NO_SHOW ? (
                noShowReport ? (
                  <div className="space-y-2">
                    <NoShowReviewStatusBadge status={noShowReport.status} />
                    <p className="text-sm leading-6 text-text-muted">
                      {noShowReport.status === "PENDING_CUSTOMER"
                        ? messages.noShowResponse.pendingWarning
                        : messages.noShowResponse.notApplicable}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm leading-6 text-text-muted">
                    {messages.errors.INVALID_TRANSITION}
                  </p>
                )
              ) : (
                <p className="text-sm leading-6 text-text-muted">
                  {messages.errors.INVALID_TRANSITION}
                </p>
              )}
              {error ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
                >
                  {messages.errors[error]}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmationDialog
        open={action !== null}
        onOpenChange={(open) => !open && setAction(null)}
        title={
          action === "arrived"
            ? copy.arrivedTitle
            : action === "completed"
              ? copy.completeTitle
              : action === "noShow"
                ? copy.noShowTitle
                : copy.cancellationTitle
        }
        description={
          action === "arrived"
            ? copy.arrivedDescription
            : action === "completed"
              ? copy.completeDescription
              : action === "noShow"
                ? copy.noShowDescription
                : copy.cancellationDescription
        }
        confirmLabel={
          action === "arrived"
            ? copy.markArrived
            : action === "completed"
              ? copy.complete
              : action === "noShow"
                ? copy.markNoShow
                : copy.confirmCancellation
        }
        tone={
          action === "cancelled" || action === "noShow" ? "danger" : "primary"
        }
        pending={pending}
        onConfirm={runAction}
      >
        {action === "cancelled" ? (
          <Textarea
            label={copy.reasonLabel}
            placeholder={copy.reasonPlaceholder}
            value={reason}
            maxLength={policy.MAX_CANCELLATION_REASON_LENGTH}
            required
            disabled={pending}
            error={
              error === "CANCELLATION_REASON_REQUIRED"
                ? messages.errors[error]
                : undefined
            }
            onChange={(event) => {
              setReason(event.target.value);
              if (error === "CANCELLATION_REASON_REQUIRED") setError(null);
            }}
          />
        ) : null}
      </ConfirmationDialog>

      <DelayDialog
        open={delayOpen}
        onOpenChange={(open) => {
          if (!delayPending) setDelayOpen(open);
        }}
        scheduledTime={appointment.time}
        currentDelayMinutes={appointment.delayMinutes}
        pending={delayPending}
        onSubmit={submitDelay}
        onRemove={removeDelay}
      />

      <RatingDialog
        appointment={appointment}
        raterType="BARBER"
        raterId={data.barber.userId}
        open={ratingOpen}
        onOpenChange={setRatingOpen}
        onSuccess={refresh}
      />
    </div>
  );
}
