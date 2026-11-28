"use client";

import type { ButtonHTMLAttributes } from "react";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { toPersianDigits } from "@/utils/persian";

export type CalendarSlotStatus = "AVAILABLE" | "BOOKED" | "BLOCKED";

export interface CalendarSlotProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  startTime: string;
  endTime?: string;
  status: CalendarSlotStatus;
  selected?: boolean;
  onSelect?: () => void;
}

const statusStyles: Record<CalendarSlotStatus, string> = {
  AVAILABLE:
    "border-success/20 bg-success-soft text-success hover:border-success/40",
  BOOKED: "border-booked/20 bg-booked-soft text-booked",
  BLOCKED: "border-cancelled/20 bg-cancelled-soft text-cancelled",
};

const statusLabels: Record<CalendarSlotStatus, string> = {
  AVAILABLE: messages.components.calendar.slot.available,
  BOOKED: messages.components.calendar.slot.booked,
  BLOCKED: messages.components.calendar.slot.blocked,
};

export function CalendarSlot({
  startTime,
  endTime,
  status,
  selected,
  onSelect,
  className,
  disabled,
  ...props
}: CalendarSlotProps) {
  const label = statusLabels[status];
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span dir="ltr" className="font-bold tabular-nums">
          {toPersianDigits(startTime)}
        </span>
        <span className="text-[11px] font-semibold">{label}</span>
      </span>
      {endTime ? (
        <span dir="ltr" className="mt-1 block text-[11px] opacity-80">
          {toPersianDigits(endTime)}
        </span>
      ) : null}
    </>
  );

  if (!onSelect) {
    return (
      <div
        className={cn(
          "min-h-12 rounded-2xl border px-3 py-2 text-sm",
          statusStyles[status],
          selected && "ring-2 ring-ring ring-offset-1",
          className,
        )}
      >
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled || status !== "AVAILABLE"}
      aria-pressed={selected}
      aria-label={`${toPersianDigits(startTime)}، ${label}`}
      onClick={onSelect}
      className={cn(
        "min-h-12 rounded-2xl border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60",
        statusStyles[status],
        selected &&
          "border-indigo-900 bg-indigo-900 text-white ring-2 ring-ring/20 ring-offset-1",
        className,
      )}
      {...props}
    >
      {content}
    </button>
  );
}
