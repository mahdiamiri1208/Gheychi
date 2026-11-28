"use client";

import { Clock3 } from "lucide-react";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { formatDuration } from "@/utils/persian";
import { toPersianDigits } from "@/utils/persian";
import type { CalendarSlotStatus } from "./CalendarSlot";

const statusLabels: Record<CalendarSlotStatus, string> = {
  AVAILABLE: messages.components.calendar.slot.available,
  BOOKED: messages.components.calendar.slot.booked,
  BLOCKED: messages.components.calendar.slot.blocked,
};

export interface AppointmentCalendarBlockProps {
  title: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  status?: CalendarSlotStatus;
  onSelect?: () => void;
  className?: string;
}

export function AppointmentCalendarBlock({
  title,
  startTime,
  endTime,
  durationMinutes,
  status = "BOOKED",
  onSelect,
  className,
}: AppointmentCalendarBlockProps) {
  const content = (
    <>
      <span className="flex items-center justify-between gap-2">
        <span className="truncate font-bold">{title}</span>
        <span className="shrink-0 rounded-full bg-white/60 px-2 py-0.5 text-[10px] font-semibold">
          {statusLabels[status]}
        </span>
      </span>
      <span className="mt-2 flex items-center gap-1.5 text-xs">
        <Clock3 aria-hidden="true" className="size-3.5" />
        <span dir="ltr">
          {toPersianDigits(startTime)} {messages.components.time.to}{" "}
          {toPersianDigits(endTime)}
        </span>
        <span aria-hidden="true">·</span>
        <span>{formatDuration(durationMinutes)}</span>
      </span>
    </>
  );

  const styles = cn(
    "block w-full rounded-2xl border px-3 py-3 text-start text-sm",
    status === "BOOKED" && "border-booked/20 bg-booked-soft text-booked",
    status === "AVAILABLE" && "border-success/20 bg-success-soft text-success",
    status === "BLOCKED" &&
      "border-cancelled/20 bg-cancelled-soft text-cancelled",
    className,
  );

  return onSelect ? (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        styles,
        "min-h-16 transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
      )}
    >
      {content}
    </button>
  ) : (
    <div className={styles}>{content}</div>
  );
}
