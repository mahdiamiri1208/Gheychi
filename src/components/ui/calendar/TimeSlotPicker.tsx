"use client";

import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { toPersianDigits } from "@/utils/persian";

export interface TimeSlotOption {
  value: string;
  disabled?: boolean;
  label?: string;
}

export interface TimeSlotPickerProps {
  slots: readonly TimeSlotOption[];
  value?: string | null;
  onValueChange: (time: string) => void;
  label?: string;
  emptyMessage?: string;
  layout?: "grid" | "strip";
  className?: string;
}

export function TimeSlotPicker({
  slots,
  value,
  onValueChange,
  label,
  emptyMessage,
  layout = "grid",
  className,
}: TimeSlotPickerProps) {
  return (
    <fieldset className={cn("space-y-3", className)}>
      {label ? (
        <legend className="text-sm font-semibold text-text-strong">
          {label}
        </legend>
      ) : null}
      {slots.length === 0 ? (
        <p className="rounded-2xl bg-indigo-50 px-4 py-5 text-center text-sm text-text-muted">
          {emptyMessage ?? messages.components.time.noSlots}
        </p>
      ) : (
        <div
          className={cn(
            layout === "strip"
              ? "scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
              : "grid grid-cols-3 gap-2 sm:grid-cols-4",
          )}
        >
          {slots.map((slot) => {
            const selected = value === slot.value;
            return (
              <button
                key={slot.value}
                type="button"
                disabled={slot.disabled}
                aria-pressed={selected}
                onClick={() => onValueChange(slot.value)}
                className={cn(
                  "min-h-12 shrink-0 rounded-2xl border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-indigo-50 disabled:text-text-muted disabled:opacity-50",
                  layout === "strip" && "min-w-24 rounded-full",
                  selected
                    ? "border-indigo-900 bg-indigo-900 text-white shadow-sm"
                    : "border-indigo-200 bg-surface text-text-body hover:border-indigo-600 hover:bg-indigo-50",
                )}
              >
                <span dir="ltr" className="tabular-nums">
                  {slot.label
                    ? toPersianDigits(slot.label)
                    : toPersianDigits(slot.value)}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
