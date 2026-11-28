"use client";

import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import {
  formatJalaliDate,
  toJalali,
  weekDayIndex,
  weekDayLabel,
} from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";

export interface DateChipOption {
  date: string;
  status?: "available" | "closed" | "busy";
  disabled?: boolean;
}

export interface DateChipStripProps {
  dates: readonly DateChipOption[];
  value: string | null;
  onValueChange: (date: string) => void;
  todayDate?: string;
  label?: string;
  className?: string;
}

export function DateChipStrip({
  dates,
  value,
  onValueChange,
  todayDate,
  label = messages.public.selectDate,
  className,
}: DateChipStripProps) {
  return (
    <fieldset className={cn("space-y-3", className)}>
      <legend className="text-sm font-semibold text-text-strong">
        {label}
      </legend>
      <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {dates.map((option) => {
          const selected = option.date === value;
          const { jd } = toJalali(option.date);
          const today = option.date === todayDate;
          const statusLabel = option.status
            ? messages.components.calendar.dateStatus[option.status]
            : null;
          return (
            <button
              key={option.date}
              type="button"
              disabled={option.disabled}
              aria-pressed={selected}
              aria-label={`${formatJalaliDate(option.date)}${option.status ? `، ${messages.components.calendar.dateStatus[option.status]}` : ""}`}
              onClick={() => onValueChange(option.date)}
              className={cn(
                "flex min-h-16 min-w-16 shrink-0 flex-col items-center justify-center rounded-2xl border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-40",
                selected
                  ? "border-indigo-900 bg-indigo-900 text-white shadow-sm"
                  : "border-indigo-200 bg-surface text-text-body hover:border-indigo-600 hover:bg-indigo-50",
                !selected &&
                  option.status === "closed" &&
                  "border-dashed bg-surface-soft text-text-muted",
                !selected &&
                  option.status === "busy" &&
                  "border-warning/30 bg-warning-soft/40 text-warning",
                today && !selected && "border-indigo-400",
              )}
            >
              <span>{weekDayLabel(weekDayIndex(option.date))}</span>
              <span dir="ltr" className="mt-1 text-lg font-bold tabular-nums">
                {toPersianDigits(jd)}
              </span>
              {today || statusLabel ? (
                <span className="text-[10px]">
                  {today ? messages.common.today : statusLabel}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
