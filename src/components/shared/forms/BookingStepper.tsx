"use client";

import { Check } from "lucide-react";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { toPersianDigits } from "@/utils/persian";

export interface BookingStep {
  label: string;
  description?: string;
}

export interface BookingStepperProps {
  steps: readonly BookingStep[];
  currentStep: number;
  onStepClick?: (index: number) => void;
  className?: string;
}

export function BookingStepper({
  steps,
  currentStep,
  onStepClick,
  className,
}: BookingStepperProps) {
  return (
    <nav
      aria-label={messages.components.stepper.progress}
      className={cn("w-full", className)}
    >
      <ol className="flex items-start">
        {steps.map((step, index) => {
          const completed = index < currentStep;
          const current = index === currentStep;
          const content = (
            <>
              <span
                className={cn(
                  "inline-flex size-10 items-center justify-center rounded-full border text-sm font-bold",
                  completed && "border-completed bg-completed text-white",
                  current &&
                    "border-indigo-900 bg-indigo-900 text-white shadow-sm",
                  !completed &&
                    !current &&
                    "border-indigo-200 bg-surface text-text-muted",
                )}
              >
                {completed ? (
                  <Check aria-hidden="true" className="size-4" />
                ) : (
                  toPersianDigits(index + 1)
                )}
              </span>
              <span
                className={cn(
                  "mt-2 block text-center text-xs font-semibold leading-5",
                  current
                    ? "text-indigo-900"
                    : completed
                      ? "text-completed"
                      : "text-text-muted",
                )}
              >
                {step.label}
              </span>
              {step.description ? (
                <span className="mt-1 hidden text-center text-[11px] leading-4 text-text-muted sm:block">
                  {step.description}
                </span>
              ) : null}
              <span className="sr-only">
                {completed
                  ? messages.components.stepper.completed
                  : current
                    ? messages.components.stepper.step
                    : messages.components.stepper.upcoming}
              </span>
            </>
          );

          return (
            <li
              key={`${step.label}-${index}`}
              className="relative flex min-w-0 flex-1 flex-col items-center"
              aria-current={current ? "step" : undefined}
            >
              {index < steps.length - 1 ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-5 h-0.5 w-full",
                    index < currentStep ? "bg-completed" : "bg-indigo-200",
                  )}
                />
              ) : null}
              {onStepClick && index <= currentStep ? (
                <button
                  type="button"
                  onClick={() => onStepClick(index)}
                  className="relative z-10 flex min-h-11 w-full flex-col items-center rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {content}
                </button>
              ) : (
                <div className="relative z-10 flex w-full flex-col items-center">
                  {content}
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
