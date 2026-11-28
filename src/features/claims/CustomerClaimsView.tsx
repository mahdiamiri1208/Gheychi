"use client";

import {
  CalendarDays,
  Check,
  Clock3,
  Inbox,
  Scissors,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { AppointmentStatusBadge } from "@/components/shared/badges";
import { ConfirmationDialog } from "@/components/shared/dialogs";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states";
import { Button, Card, notify } from "@/components/ui";
import { routes } from "@/config/routes";
import type { ClaimDecision } from "@/domain/policies";
import type { Appointment } from "@/domain/types";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { useCustomerClaims } from "./useCustomerClaims";

interface PendingClaimDecision {
  appointmentId: string;
  decision: ClaimDecision;
}

export function CustomerClaimsView() {
  const state = useCustomerClaims();
  const session = useSessionStore((store) => store.session);
  const [decision, setDecision] = useState<PendingClaimDecision | null>(null);
  const [pending, setPending] = useState(false);
  const submittingRef = useRef(false);

  const confirmDecision = () => {
    if (!decision || !session?.authenticated || submittingRef.current) return;

    submittingRef.current = true;
    setPending(true);

    try {
      const result = services.claims.decide({
        appointmentId: decision.appointmentId,
        userId: session.userId,
        session,
        decision: decision.decision,
      });

      setDecision(null);
      if (!result.ok) {
        notify({
          title:
            result.error === "PROFILE_REQUIRED"
              ? messages.claims.profileRequired
              : messages.errors[result.error],
          tone: "error",
        });
        return;
      }

      notify({
        title:
          decision.decision === "CONFIRM"
            ? messages.claims.confirmSuccess
            : messages.claims.rejectSuccess,
        tone: "success",
      });
    } catch {
      setDecision(null);
      notify({ title: messages.errors.INVALID_INPUT, tone: "error" });
    } finally {
      submittingRef.current = false;
      setPending(false);
    }
  };

  return (
    <div dir="rtl" className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {messages.claims.title}
        </h1>
        <p className="text-sm leading-6 text-text-muted sm:text-base">
          {messages.claims.description}
        </p>
      </header>

      {state.status === "loading" ? <LoadingSkeleton rows={2} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
          retrying={false}
        />
      ) : null}
      {state.status === "profile_required" ? (
        <EmptyState
          title={messages.errors.PROFILE_REQUIRED}
          description={messages.claims.profileRequired}
          icon={<UserRound aria-hidden="true" className="size-6" />}
          action={
            <Button asChild withArrow={false}>
              <Link href={routes.customer.profile}>
                {messages.common.profile}
              </Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "empty" ? (
        <EmptyState
          title={messages.empty.noClaims}
          description={messages.claims.emptyDescription}
          icon={<Inbox aria-hidden="true" className="size-6" />}
        />
      ) : null}
      {state.status === "ready" ? (
        <section
          aria-label={messages.claims.title}
          className="grid min-w-0 gap-4 2xl:grid-cols-2"
        >
          {state.appointments.map((appointment) => (
            <ClaimCard
              key={appointment.id}
              appointment={appointment}
              onDecide={(nextDecision) =>
                setDecision({
                  appointmentId: appointment.id,
                  decision: nextDecision,
                })
              }
            />
          ))}
        </section>
      ) : null}

      <ConfirmationDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (pending) return;
          if (!open) setDecision(null);
        }}
        title={
          decision?.decision === "REJECT"
            ? messages.claims.rejectTitle
            : messages.claims.confirmTitle
        }
        description={
          decision?.decision === "REJECT"
            ? messages.claims.rejectDescription
            : messages.claims.confirmDescription
        }
        confirmLabel={
          decision?.decision === "REJECT"
            ? messages.claims.reject
            : messages.claims.confirm
        }
        cancelLabel={messages.common.cancel}
        tone={decision?.decision === "REJECT" ? "danger" : "primary"}
        pending={pending}
        onConfirm={confirmDecision}
      />
    </div>
  );
}

function ClaimCard({
  appointment,
  onDecide,
}: {
  appointment: Appointment;
  onDecide: (decision: ClaimDecision) => void;
}) {
  return (
    <Card className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
          <Scissors aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-bold leading-7 text-text-strong">
            {appointment.barberName}
          </h2>
          <p className="mt-1 text-sm leading-6 text-text-muted">
            {appointment.serviceName}
          </p>
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>

      <div className="grid gap-3 rounded-2xl bg-surface-soft p-4 text-sm text-text-body sm:grid-cols-2">
        <time
          dateTime={`${appointment.date}T${appointment.time}`}
          className="flex items-center gap-2"
        >
          <CalendarDays
            aria-hidden="true"
            className="size-4 shrink-0 text-indigo-700"
          />
          <span>{formatJalaliDate(appointment.date)}</span>
        </time>
        <time
          dateTime={`${appointment.date}T${appointment.time}`}
          className="flex items-center gap-2"
        >
          <Clock3
            aria-hidden="true"
            className="size-4 shrink-0 text-indigo-700"
          />
          <span dir="ltr" className="tabular-nums">
            {toPersianDigits(appointment.time)}
          </span>
        </time>
        <div className="flex items-center gap-2 sm:col-span-2">
          <UserRound
            aria-hidden="true"
            className="size-4 shrink-0 text-indigo-700"
          />
          <div className="min-w-0">
            <p className="text-xs leading-5 text-text-muted">
              {messages.claims.guestName}
            </p>
            <p className="font-semibold leading-6 text-text-strong">
              {appointment.guestName}
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          withArrow={false}
          onClick={() => onDecide("REJECT")}
        >
          <X aria-hidden="true" className="size-4" />
          {messages.claims.reject}
        </Button>
        <Button
          type="button"
          withArrow={false}
          onClick={() => onDecide("CONFIRM")}
        >
          <Check aria-hidden="true" className="size-4" />
          {messages.claims.confirm}
        </Button>
      </div>
    </Card>
  );
}
