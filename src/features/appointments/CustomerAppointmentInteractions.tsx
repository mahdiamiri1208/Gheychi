"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ConfirmationStatusBadge,
  NoShowReviewStatusBadge,
} from "@/components/shared/badges";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { Button, notify } from "@/components/ui";
import { routes } from "@/config/routes";
import { getRescheduleEligibility } from "@/domain/policies";
import { isHistoricalConfirmationActive } from "@/domain/policies/shared";
import type {
  Appointment,
  AppointmentInternalState,
  NoShowReviewStatus,
} from "@/domain/types";
import { AppointmentStatus, ConfirmationStatus } from "@/domain/types";
import { messages } from "@/messages/fa";
import { RatingDialog } from "@/features/ratings/RatingDialog";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useSessionStore } from "@/store/session";

export function CustomerRescheduleAction({
  appointment,
  internalState,
}: {
  appointment: Appointment;
  internalState: AppointmentInternalState;
}) {
  const nowIso = useClockStore((state) => state.nowIso);
  const eligibility = getRescheduleEligibility({
    appointment,
    internalState,
    now: new Date(nowIso),
  });
  if (!eligibility.eligible) return null;

  return (
    <Button asChild variant="outline" fullWidth withArrow={false}>
      <Link href={routes.customer.reschedule(appointment.id)}>
        {messages.customer.reschedule}
      </Link>
    </Button>
  );
}

export function CustomerRatingAction({
  appointment,
}: {
  appointment: Appointment;
}) {
  const session = useSessionStore((state) => state.session);
  const [open, setOpen] = useState(false);
  if (!session || appointment.status !== AppointmentStatus.COMPLETED)
    return null;

  const eligibility = services.ratings.eligibility({
    appointmentId: appointment.id,
    raterId: session.userId,
    raterType: "CUSTOMER",
  });

  return (
    <>
      {eligibility.ok ? (
        <Button
          type="button"
          fullWidth
          withArrow={false}
          onClick={() => setOpen(true)}
        >
          {messages.customer.rateBarber}
        </Button>
      ) : (
        <p className="rounded-2xl bg-surface-soft p-3 text-sm leading-6 text-text-muted">
          {messages.errors[eligibility.error]}
        </p>
      )}
      <RatingDialog
        appointment={appointment}
        raterType="CUSTOMER"
        raterId={session.userId}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}

export function CustomerNoShowAction({
  appointment,
  reportStatus,
}: {
  appointment: Appointment;
  reportStatus: NoShowReviewStatus | null;
}) {
  if (appointment.status !== AppointmentStatus.NO_SHOW || !reportStatus) {
    return null;
  }

  const pending = reportStatus === "PENDING_CUSTOMER";
  return (
    <div className="space-y-3">
      <NoShowReviewStatusBadge status={reportStatus} />
      <p className="text-sm leading-6 text-text-muted">
        {pending
          ? messages.noShowResponse.pendingWarning
          : messages.noShowResponse.notApplicable}
      </p>
      {pending ? (
        <Button asChild variant="outline" fullWidth withArrow={false}>
          <Link href={routes.customer.noShowResponse(appointment.id)}>
            {messages.noShowResponse.title}
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

export function CustomerHistoricalConfirmationAction({
  appointment,
  internalState,
}: {
  appointment: Appointment;
  internalState: AppointmentInternalState;
}) {
  const session = useSessionStore((state) => state.session);
  const nowIso = useClockStore((state) => state.nowIso);
  const [confirmReject, setConfirmReject] = useState(false);
  const [pending, setPending] = useState(false);

  if (
    appointment.confirmationStatus !== ConfirmationStatus.PENDING ||
    !session
  ) {
    return null;
  }

  const active = isHistoricalConfirmationActive(
    appointment.confirmationStatus,
    {
      appointmentId: appointment.id,
      code: internalState.confirmationCode ?? "",
      expiresAt: internalState.confirmationExpiresAt ?? "",
      attempts: internalState.confirmationAttempts,
    },
    new Date(nowIso),
  );

  return (
    <div className="space-y-3">
      <ConfirmationStatusBadge status={appointment.confirmationStatus} />
      {active.ok ? (
        <>
          <Button asChild variant="outline" fullWidth withArrow={false}>
            <Link href={routes.historicalConfirmation(appointment.id)}>
              {messages.historicalConfirmation.title}
            </Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            fullWidth
            withArrow={false}
            onClick={() => setConfirmReject(true)}
          >
            {messages.customer.rejectHistorical}
          </Button>
        </>
      ) : (
        <p className="text-sm leading-6 text-text-muted">
          {messages.historicalConfirmation.expired}
        </p>
      )}

      <ConfirmationDialog
        open={confirmReject}
        onOpenChange={(open) => {
          if (!pending) setConfirmReject(open);
        }}
        title={messages.historicalConfirmation.rejectTitle}
        description={messages.historicalConfirmation.rejectDescription}
        confirmLabel={messages.historicalConfirmation.reject}
        tone="danger"
        pending={pending}
        onConfirm={() => {
          if (pending) return;
          setPending(true);
          const result = services.historicalConfirmations.reject(
            appointment.id,
            session.userId,
          );
          setPending(false);
          setConfirmReject(false);
          if (!result.ok) {
            notify({ title: messages.errors[result.error], tone: "error" });
            return;
          }
          notify({ title: messages.historicalConfirmation.rejected });
        }}
      />
    </div>
  );
}
