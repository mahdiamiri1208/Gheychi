"use client";

import { Input } from "../Input";
import { messages } from "@/messages/fa";
import { isValidTime, timeToMinutes } from "@/utils/time";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";
import { cn } from "@/utils/cn";

export interface TimeRangeInputProps {
  startTime: string;
  endTime: string;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
  disabled?: boolean;
  className?: string;
}

export function TimeRangeInput({
  startTime,
  endTime,
  onStartTimeChange,
  onEndTimeChange,
  disabled,
  className,
}: TimeRangeInputProps) {
  const invalidRange = Boolean(
    startTime &&
    endTime &&
    isValidTime(startTime) &&
    isValidTime(endTime) &&
    timeToMinutes(endTime) <= timeToMinutes(startTime),
  );

  return (
    <div className={cn("grid gap-4 sm:grid-cols-2", className)}>
      <Input
        type="text"
        dir="ltr"
        lang="fa-IR"
        inputMode="text"
        autoComplete="off"
        maxLength={5}
        placeholder="۰۰:۰۰"
        value={toPersianDigits(startTime)}
        onChange={(event) =>
          onStartTimeChange(
            toLatinDigits(event.target.value)
              .replace(/[^\d:]/g, "")
              .slice(0, 5),
          )
        }
        label={messages.components.time.start}
        disabled={disabled}
        className="text-center tabular-nums"
      />
      <Input
        type="text"
        dir="ltr"
        lang="fa-IR"
        inputMode="text"
        autoComplete="off"
        maxLength={5}
        placeholder="۰۰:۰۰"
        value={toPersianDigits(endTime)}
        onChange={(event) =>
          onEndTimeChange(
            toLatinDigits(event.target.value)
              .replace(/[^\d:]/g, "")
              .slice(0, 5),
          )
        }
        label={messages.components.time.end}
        error={invalidRange ? messages.validation.startBeforeEnd : undefined}
        disabled={disabled}
        className="text-center tabular-nums"
      />
    </div>
  );
}
