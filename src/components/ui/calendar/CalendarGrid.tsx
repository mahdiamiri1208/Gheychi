"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { WEEK_DAYS } from "@/domain/weekday";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import {
  getJalaliMonthDays,
  jalaliMonthLabel,
  toGregorian,
  weekDayIndex,
  weekDayLabel,
} from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";

export type CalendarDateState = "available" | "busy" | "closed";

export interface CalendarDateMeta {
  disabled?: boolean;
  state?: CalendarDateState;
}

export interface CalendarGridProps {
  year: number;
  month: number;
  selectedDate?: string | null;
  todayDate?: string;
  minDate?: string;
  maxDate?: string;
  onSelect: (isoDate: string) => void;
  onMonthChange: (year: number, month: number) => void;
  getDateMeta?: (isoDate: string) => CalendarDateMeta | undefined;
  className?: string;
}

function isoForDay(year: number, month: number, day: number): string {
  const gregorian = toGregorian(year, month, day);
  return `${gregorian.year}-${String(gregorian.month).padStart(2, "0")}-${String(gregorian.day).padStart(2, "0")}`;
}

export function CalendarGrid({
  year,
  month,
  selectedDate,
  todayDate,
  minDate,
  maxDate,
  onSelect,
  onMonthChange,
  getDateMeta,
  className,
}: CalendarGridProps) {
  const dayCount = getJalaliMonthDays(year, month);
  const firstIso = isoForDay(year, month, 1);
  const leadingCells = weekDayIndex(firstIso);
  const monthName = toPersianDigits(jalaliMonthLabel(year, month));
  const cells = [
    ...Array<number | null>(leadingCells).fill(null),
    ...Array.from({ length: dayCount }, (_, index) => index + 1),
  ];
  const rows = Array.from(
    { length: Math.ceil(cells.length / WEEK_DAYS.length) },
    (_, rowIndex) =>
      cells.slice(
        rowIndex * WEEK_DAYS.length,
        (rowIndex + 1) * WEEK_DAYS.length,
      ),
  );

  const moveMonth = (amount: number) => {
    if (month === 12 && amount === 1) onMonthChange(year + 1, 1);
    else if (month === 1 && amount === -1) onMonthChange(year - 1, 12);
    else onMonthChange(year, month + amount);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={messages.components.calendar.nextMonth}
          onClick={() => moveMonth(1)}
          className="inline-flex size-11 items-center justify-center rounded-full border border-indigo-100 bg-surface text-indigo-900 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <p aria-live="polite" className="text-sm font-bold text-text-strong">
          {monthName}
        </p>
        <button
          type="button"
          aria-label={messages.components.calendar.previousMonth}
          onClick={() => moveMonth(-1)}
          className="inline-flex size-11 items-center justify-center rounded-full border border-indigo-100 bg-surface text-indigo-900 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div
        role="grid"
        aria-label={`${messages.components.calendar.title}، ${monthName}`}
        className="space-y-1"
      >
        <div role="row" className="grid grid-cols-7 gap-1">
          {WEEK_DAYS.map((day) => (
            <div
              key={day}
              role="columnheader"
              className="flex min-h-9 items-center justify-center text-[11px] font-medium text-text-muted"
            >
              {weekDayLabel(day)}
            </div>
          ))}
        </div>
        {rows.map((row, rowIndex) => (
          <div
            key={`week-row-${rowIndex}`}
            role="row"
            className="grid grid-cols-7 gap-1"
          >
            {row.map((day, columnIndex) => {
              if (day === null) {
                return (
                  <span
                    key={`empty-${rowIndex}-${columnIndex}`}
                    role="gridcell"
                    aria-hidden="true"
                    className="min-h-12"
                  />
                );
              }
              const isoDate = isoForDay(year, month, day);
              const meta = getDateMeta?.(isoDate);
              const disabled =
                meta?.disabled ||
                Boolean(
                  (minDate && isoDate < minDate) ||
                  (maxDate && isoDate > maxDate),
                );
              const selected = selectedDate === isoDate;
              const state = meta?.state;
              const stateLabel = state
                ? messages.components.calendar.dateStatus[state]
                : undefined;
              const dateLabel = `${weekDayLabel(weekDayIndex(isoDate))}، ${toPersianDigits(day)} ${monthName}${stateLabel ? `، ${stateLabel}` : ""}`;

              return (
                <button
                  key={isoDate}
                  type="button"
                  role="gridcell"
                  aria-label={dateLabel}
                  aria-selected={selected}
                  aria-current={todayDate === isoDate ? "date" : undefined}
                  disabled={disabled}
                  onClick={() => onSelect(isoDate)}
                  className={cn(
                    "relative mx-auto flex min-h-14 min-w-11 flex-col items-center justify-center rounded-2xl px-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed",
                    state === "closed" &&
                      "text-cancelled line-through opacity-60",
                    state === "busy" && "text-warning",
                    state === "available" && "text-completed",
                    selected &&
                      "bg-indigo-900 text-white shadow-sm hover:bg-indigo-900",
                    !selected && !disabled && "hover:bg-indigo-50",
                    disabled && !selected && "opacity-35",
                  )}
                >
                  <span>{toPersianDigits(day)}</span>
                  {state && !selected ? (
                    <span className="mt-0.5 text-[8px] font-medium leading-none">
                      {state === "available"
                        ? messages.components.calendar.dateStatus.availableShort
                        : state === "busy"
                          ? messages.components.calendar.dateStatus.busyShort
                          : messages.components.calendar.dateStatus.closedShort}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
