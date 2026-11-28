"use client";

import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { Button } from "../Button";
import { Dialog, DialogContent, DialogTrigger } from "../Dialog";
import { messages } from "@/messages/fa";
import { formatJalaliDate, toJalali } from "@/utils/jalali";
import { isoInTehran } from "@/utils/time";
import { toPersianDigits } from "@/utils/persian";
import { CalendarGrid, type CalendarDateMeta } from "./CalendarGrid";

export interface PersianDatePickerProps {
  value: string | null;
  onValueChange: (isoDate: string | null) => void;
  label?: string;
  description?: string;
  error?: string;
  minDate?: string;
  maxDate?: string;
  todayDate?: string;
  disabled?: boolean;
  getDateMeta?: (isoDate: string) => CalendarDateMeta | undefined;
  className?: string;
}

export function PersianDatePicker({
  value,
  onValueChange,
  label,
  description,
  error,
  minDate,
  maxDate,
  todayDate,
  disabled,
  getDateMeta,
  className,
}: PersianDatePickerProps) {
  const [open, setOpen] = useState(false);
  const getInitialMonth = () => {
    const isoDate = value ?? todayDate ?? isoInTehran(new Date());
    const { jy, jm } = toJalali(isoDate);
    return { year: jy, month: jm };
  };
  const [visibleMonth, setVisibleMonth] = useState(getInitialMonth);

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) setVisibleMonth(getInitialMonth());
    setOpen(nextOpen);
  };

  return (
    <div className={className}>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        {label ? (
          <span className="mb-2 block text-sm font-semibold text-text-strong">
            {label}
          </span>
        ) : null}
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="outline"
            fullWidth
            disabled={disabled}
            withArrow={false}
            className="justify-between bg-surface font-normal"
            aria-invalid={error ? true : undefined}
            aria-label={`${label ?? messages.components.calendar.title}: ${value ? toPersianDigits(formatJalaliDate(value)) : messages.components.calendar.noDate}`}
          >
            <span className="flex items-center gap-2">
              <CalendarDays
                aria-hidden="true"
                className="size-4 text-indigo-600"
              />
              <span className={cnDisplay(value)}>
                {value
                  ? toPersianDigits(formatJalaliDate(value))
                  : messages.components.calendar.noDate}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="size-7 rounded-full bg-indigo-100"
            />
          </Button>
        </DialogTrigger>
        <DialogContent
          title={messages.components.calendar.title}
          description={description ?? messages.components.calendar.chooseDate}
          footer={
            <>
              <Button
                type="button"
                variant="ghost"
                withArrow={false}
                onClick={() => onValueChange(null)}
                disabled={disabled}
              >
                {messages.common.reset}
              </Button>
              <Button
                type="button"
                withArrow={false}
                onClick={() => {
                  if (
                    todayDate &&
                    (!minDate || todayDate >= minDate) &&
                    (!maxDate || todayDate <= maxDate)
                  )
                    onValueChange(todayDate);
                  handleOpenChange(false);
                }}
                disabled={
                  !todayDate ||
                  Boolean(
                    (minDate && todayDate < minDate) ||
                    (maxDate && todayDate > maxDate),
                  )
                }
              >
                {messages.common.today}
              </Button>
            </>
          }
        >
          <CalendarGrid
            year={visibleMonth.year}
            month={visibleMonth.month}
            selectedDate={value}
            todayDate={todayDate}
            minDate={minDate}
            maxDate={maxDate}
            getDateMeta={getDateMeta}
            onMonthChange={(year, month) => setVisibleMonth({ year, month })}
            onSelect={(isoDate) => {
              onValueChange(isoDate);
              setOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
      {error ? (
        <p role="alert" className="mt-2 text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function cnDisplay(value: string | null) {
  return value ? "text-text-strong" : "text-text-muted";
}
