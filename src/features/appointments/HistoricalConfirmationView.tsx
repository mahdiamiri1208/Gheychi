"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ConfirmationStatusBadge } from "@/components/shared/badges";
import { OTPInput } from "@/components/shared/forms/OTPInput";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button, Card } from "@/components/ui";
import { policy } from "@/config/policy";
import type { DomainErrorCode } from "@/domain/result";
import { ConfirmationStatus } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { HistoricalConfirmationState } from "@/services/historical-confirmation.service";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";

export interface HistoricalConfirmationViewProps {
  appointmentId: string;
}

type ConfirmationViewState =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "error"; error: DomainErrorCode }
  | { status: "ready"; value: HistoricalConfirmationState };

interface ConfirmationNotice {
  tone: "success" | "error";
  message: string;
}

function normalizeCode(value: string): string {
  return toLatinDigits(value)
    .replace(/\D/g, "")
    .slice(0, policy.OTP_LENGTH);
}

function loadConfirmation(appointmentId: string): ConfirmationViewState {
  const result = services.historicalConfirmations.getState(appointmentId);
  if (!result.ok) {
    return result.error === "NOT_FOUND"
      ? { status: "notFound" }
      : { status: "error", error: result.error };
  }
  return { status: "ready", value: result.value };
}

function getStatusNotice(
  state: HistoricalConfirmationState,
): ConfirmationNotice | null {
  switch (state.status) {
    case ConfirmationStatus.CONFIRMED:
      return { tone: "success", message: messages.historicalConfirmation.success };
    case ConfirmationStatus.EXPIRED:
      return { tone: "error", message: messages.historicalConfirmation.expired };
    case ConfirmationStatus.PENDING:
      return state.confirmation &&
        state.confirmation.attempts >= policy.CONFIRMATION_MAX_ATTEMPTS
        ? {
            tone: "error",
            message: messages.historicalConfirmation.attemptsExceeded,
          }
        : null;
    default:
      return { tone: "error", message: messages.historicalConfirmation.notPending };
  }
}

function getVerificationNotice(error: DomainErrorCode): ConfirmationNotice {
  switch (error) {
    case "CONFIRMATION_INVALID_CODE":
      return { tone: "error", message: messages.historicalConfirmation.invalid };
    case "CONFIRMATION_EXPIRED":
      return { tone: "error", message: messages.historicalConfirmation.expired };
    case "CONFIRMATION_ATTEMPTS_EXCEEDED":
      return {
        tone: "error",
        message: messages.historicalConfirmation.attemptsExceeded,
      };
    case "CONFIRMATION_NOT_PENDING":
      return { tone: "error", message: messages.historicalConfirmation.notPending };
    default:
      return { tone: "error", message: messages.errors[error] };
  }
}

export function HistoricalConfirmationView({
  appointmentId,
}: HistoricalConfirmationViewProps) {
  const hydrated = useHydrated();
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [viewState, setViewState] = useState<ConfirmationViewState>({
    status: "loading",
  });
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<ConfirmationNotice | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    setViewState(loadConfirmation(appointmentId));
  }, [appointmentId, database, hydrated, nowIso]);

  useEffect(() => {
    setCode("");
    setFeedback(null);
  }, [appointmentId]);

  if (!hydrated || viewState.status === "loading") {
    return <LoadingSkeleton />;
  }

  if (viewState.status === "notFound") {
    return (
      <EmptyState
        title={messages.errors.NOT_FOUND}
        description={messages.common.notFoundDescription}
      />
    );
  }

  if (viewState.status === "error") {
    return <ErrorState description={messages.errors[viewState.error]} />;
  }

  const state = viewState.value;
  const attempts = state.confirmation?.attempts ?? 0;
  const canVerify =
    state.status === ConfirmationStatus.PENDING &&
    state.confirmation !== null &&
    attempts < policy.CONFIRMATION_MAX_ATTEMPTS;
  const normalizedCode = normalizeCode(code);
  const statusNotice = getStatusNotice(state);
  const notices = statusNotice
    ? feedback && feedback.message !== statusNotice.message
      ? [statusNotice, feedback]
      : [statusNotice]
    : feedback
      ? [feedback]
      : [];

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      submitting ||
      !canVerify ||
      normalizedCode.length !== policy.OTP_LENGTH
    ) {
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const result = services.historicalConfirmations.verify(
        appointmentId,
        normalizedCode,
      );
      setViewState(loadConfirmation(appointmentId));
      if (!result.ok) {
        setFeedback(getVerificationNotice(result.error));
        return;
      }
      setFeedback({
        tone: "success",
        message: messages.historicalConfirmation.success,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="mx-auto max-w-xl space-y-6 p-6 sm:p-8">
      <header className="space-y-3 text-center">
        <h1 className="text-2xl font-bold leading-9 text-text-strong">
          {messages.historicalConfirmation.title}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.historicalConfirmation.description}
        </p>
        <ConfirmationStatusBadge status={state.status} />
      </header>

      {notices.length > 0 ? (
        <div aria-live="polite" className="space-y-2">
          {notices.map((notice) => (
            <p
              key={notice.message}
              role={notice.tone === "error" ? "alert" : "status"}
              className={
                notice.tone === "error"
                  ? "rounded-xl bg-danger-soft px-4 py-3 text-center text-sm font-medium text-danger"
                  : "rounded-xl bg-success-soft px-4 py-3 text-center text-sm font-medium text-success"
              }
            >
              {notice.message}
            </p>
          ))}
        </div>
      ) : null}

      {canVerify ? (
        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-3">
            <p className="text-center text-sm font-semibold text-text-strong">
              {messages.historicalConfirmation.reference}
            </p>
            <p className="text-center">
              <bdi dir="ltr" className="font-bold tabular-nums text-text-strong">
                {state.appointment.id}
              </bdi>
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-center text-sm font-semibold text-text-strong">
              {messages.historicalConfirmation.code}
            </p>
            <OTPInput
              name="confirmationCode"
              value={code}
              onChange={setCode}
              length={policy.OTP_LENGTH}
              disabled={submitting}
              invalid={feedback?.tone === "error"}
              autoFocus
            />
            {attempts > 0 ? (
              <p className="text-center text-xs leading-5 text-text-muted">
                {messages.authExtra.remainingAttempts}:{" "}
                <bdi dir="ltr" className="tabular-nums">
                  {toPersianDigits(
                    policy.CONFIRMATION_MAX_ATTEMPTS - attempts,
                  )}{" "}
                  / {toPersianDigits(policy.CONFIRMATION_MAX_ATTEMPTS)}
                </bdi>
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            size="lg"
            fullWidth
            withArrow={false}
            loading={submitting}
            disabled={normalizedCode.length !== policy.OTP_LENGTH}
          >
            {messages.historicalConfirmation.verify}
          </Button>
        </form>
      ) : null}
    </Card>
  );
}
