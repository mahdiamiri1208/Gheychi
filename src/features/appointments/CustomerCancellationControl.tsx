"use client";

import { useMemo, useState } from "react";
import { classifyCancellation } from "@/domain/policies";
import type {
  Appointment,
  AppointmentInternalState,
  CancellationClassification,
} from "@/domain/types";
import type { DomainErrorCode } from "@/domain/result";
import { CancellationDialog } from "@/components/shared/dialogs/CancellationDialog";
import { Button, type ButtonProps, notify } from "@/components/ui";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";

export interface CustomerCancellationControlProps {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  customerId: string;
  buttonVariant?: ButtonProps["variant"];
  buttonClassName?: string;
  fullWidth?: boolean;
}

function getClassificationDescription(
  classification: CancellationClassification,
): string {
  switch (classification) {
    case "CUSTOMER_EARLY":
      return messages.customer.cancellationEarlyDescription;
    case "CUSTOMER_LATE":
      return messages.customer.cancellationLateDescription;
    case "BARBER_DELAY":
      return messages.customer.cancellationDelayDescription;
    default:
      return messages.components.dialogs.cancellationDescription;
  }
}

export function CustomerCancellationControl({
  appointment,
  internalState,
  customerId,
  buttonVariant = "ghost",
  buttonClassName,
  fullWidth = false,
}: CustomerCancellationControlProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const nowIso = useClockStore((state) => state.nowIso);

  const classificationResult = useMemo(
    () =>
      classifyCancellation({
        appointment,
        actor: "CUSTOMER",
        now: new Date(nowIso),
        barberDelayRemedyAvailable: internalState.barberDelayRemedyAvailable,
      }),
    [appointment, internalState.barberDelayRemedyAvailable, nowIso],
  );

  if (appointment.status !== "BOOKED") return null;

  const classification = classificationResult.ok
    ? classificationResult.value
    : undefined;

  const handleSubmit = (reason: string) => {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const result = services.appointmentCancellation.cancel({
        appointmentId: appointment.id,
        actor: "CUSTOMER",
        customerId,
        reason: reason || undefined,
      });
      if (!result.ok) {
        setError(result.error);
        notify({
          title: messages.errors[result.error],
          tone: "error",
        });
        return;
      }

      setOpen(false);
      notify({ title: messages.customer.cancellationSuccess });
    } catch {
      setError("INVALID_INPUT");
      notify({ title: messages.errors.INVALID_INPUT, tone: "error" });
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant={buttonVariant}
        className={buttonClassName}
        fullWidth={fullWidth}
        withArrow={false}
        disabled={!classificationResult.ok}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {messages.customer.cancelAppointment}
      </Button>
      <CancellationDialog
        open={open}
        onOpenChange={(nextOpen) => {
          if (pending) return;
          setOpen(nextOpen);
          if (!nextOpen) setError(null);
        }}
        appointmentSummary={
          <div className="space-y-2">
            <p className="font-bold text-text-strong">
              {appointment.barberName} · {appointment.serviceName}
            </p>
            <p className="text-text-body">
              {formatJalaliDate(appointment.date)}
            </p>
            <p className="text-text-muted">
              <span dir="ltr" className="tabular-nums">
                {toPersianDigits(appointment.time)}{" "}
                {messages.components.time.to}{" "}
                {toPersianDigits(appointment.endTime)}
              </span>
              {" · "}
              {formatDuration(appointment.durationMinutes)}
            </p>
          </div>
        }
        classification={classification}
        classificationDescription={
          classification
            ? getClassificationDescription(classification)
            : undefined
        }
        noFeeNote={messages.customer.cancellationNoFee}
        error={error ? messages.errors[error] : undefined}
        pending={pending}
        onSubmit={handleSubmit}
      />
    </>
  );
}
