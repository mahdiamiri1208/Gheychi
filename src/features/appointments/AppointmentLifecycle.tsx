"use client";

import { Check } from "lucide-react";
import { AppointmentStatus } from "@/domain/types";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "@/utils/persian";
import { cn } from "@/utils/cn";

const lifecycleSteps = [
  messages.customer.lifecycleBooked,
  messages.customer.lifecycleArrived,
  messages.customer.lifecycleCompleted,
] as const;

export function AppointmentLifecycle({
  status,
}: {
  status: AppointmentStatus;
}) {
  const alternativeOutcome =
    status === AppointmentStatus.CANCELLED ||
    status === AppointmentStatus.NO_SHOW
      ? status
      : null;
  const steps = alternativeOutcome
    ? [
        messages.customer.lifecycleBooked,
        messages.statuses.appointment[alternativeOutcome],
      ]
    : lifecycleSteps;
  const currentStep = alternativeOutcome
    ? 1
    : status === AppointmentStatus.BOOKED
      ? 0
      : status === AppointmentStatus.ARRIVED
        ? 1
        : 2;

  return (
    <div className="space-y-5">
      <h2 className="text-lg font-bold leading-7 text-text-strong">
        {messages.customer.lifecycle}
      </h2>
      <ol aria-label={messages.customer.lifecycle} className="space-y-0">
        {steps.map((label, index) => {
          const completed = index < currentStep;
          const current = index === currentStep;
          return (
            <li
              key={label}
              aria-current={current ? "step" : undefined}
              className={cn(
                "relative flex items-center gap-3 pb-6 last:pb-0",
                index < steps.length - 1 &&
                  "before:absolute before:start-5 before:top-10 before:bottom-0 before:w-px before:bg-indigo-100",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 inline-flex size-10 shrink-0 items-center justify-center rounded-full border text-sm font-bold",
                  completed && "border-success bg-success text-white",
                  current && "border-indigo-900 bg-indigo-900 text-white",
                  !completed &&
                    !current &&
                    "border-indigo-200 bg-indigo-50 text-text-muted",
                )}
              >
                {completed ? (
                  <Check className="size-4" />
                ) : (
                  toPersianDigits(index + 1)
                )}
              </span>
              <span
                className={cn(
                  "text-sm font-semibold",
                  current || completed ? "text-text-strong" : "text-text-muted",
                )}
              >
                {label}
                <span className="sr-only">
                  {completed
                    ? messages.components.stepper.completed
                    : current
                      ? messages.common.selected
                      : messages.components.stepper.upcoming}
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
