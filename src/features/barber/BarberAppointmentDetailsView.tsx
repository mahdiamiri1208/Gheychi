"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, UserCheck, XCircle } from "lucide-react";
import {
  AppointmentStatusBadge,
  ConfirmationStatusBadge,
} from "@/components/shared/badges/StatusBadges";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Textarea } from "@/components/ui/Textarea";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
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

type PendingAction = "arrived" | "completed" | "cancelled" | null;

export function BarberAppointmentDetailsView({
  appointmentId,
}: {
  appointmentId: string;
}) {
  const { data, refresh } = useBarberWorkspace();
  const entry = data.appointments.find(
    (candidate) => candidate.appointment.id === appointmentId,
  );
  const [action, setAction] = useState<PendingAction>(null);
  const [pending, setPending] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<DomainErrorCode | null>(null);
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
            : copy.cancellationSuccess,
    });
    setAction(null);
    setReason("");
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
        ? toPersianDigits(appointment.expectedArrivalTime.slice(11, 16))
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
              : copy.cancellationTitle
        }
        description={
          action === "arrived"
            ? copy.arrivedDescription
            : action === "completed"
              ? copy.completeDescription
              : copy.cancellationDescription
        }
        confirmLabel={
          action === "arrived"
            ? copy.markArrived
            : action === "completed"
              ? copy.complete
              : copy.confirmCancellation
        }
        tone={action === "cancelled" ? "danger" : "primary"}
        pending={pending}
        onConfirm={runAction}
      >
        {action === "cancelled" ? (
          <Textarea
            label={copy.reasonLabel}
            placeholder={copy.reasonPlaceholder}
            value={reason}
            maxLength={255}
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
    </div>
  );
}
