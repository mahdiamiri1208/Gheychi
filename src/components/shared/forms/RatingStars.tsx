"use client";

import { Star } from "lucide-react";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { toPersianDigits } from "@/utils/persian";

export interface RatingStarsProps {
  value: number;
  onChange?: (value: number) => void;
  readOnly?: boolean;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
  label?: string;
}

export function RatingStars({
  value,
  onChange,
  readOnly = false,
  disabled,
  size = "md",
  className,
  label = messages.components.rating.label,
}: RatingStarsProps) {
  const interactive = Boolean(onChange) && !readOnly;
  const iconSize =
    size === "sm" ? "size-5" : size === "lg" ? "size-8" : "size-6";

  if (!interactive) {
    return (
      <div
        role="img"
        aria-label={`${label}: ${toPersianDigits(value)} ${messages.components.rating.star}`}
        className={cn("inline-flex items-center gap-1", className)}
      >
        {Array.from({ length: policy.MAX_RATING }, (_, index) => (
          <Star
            key={index}
            aria-hidden="true"
            className={cn(
              iconSize,
              index < value
                ? "fill-warning text-warning"
                : "fill-indigo-100 text-indigo-100",
            )}
          />
        ))}
      </div>
    );
  }

  return (
    <fieldset className={cn("space-y-2", className)} disabled={disabled}>
      <legend className="text-sm font-semibold text-text-strong">
        {label}
      </legend>
      <div className="flex items-center gap-1">
        {Array.from({ length: policy.MAX_RATING }, (_, index) => {
          const rating = index + 1;
          const selected = rating === value;
          return (
            <button
              key={rating}
              type="button"
              disabled={disabled}
              aria-label={`${toPersianDigits(rating)} ${messages.components.rating.star}`}
              aria-pressed={selected}
              onClick={() => onChange?.(rating)}
              className="inline-flex size-11 items-center justify-center rounded-full transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Star
                aria-hidden="true"
                className={cn(
                  iconSize,
                  rating <= value
                    ? "fill-warning text-warning"
                    : "fill-indigo-100 text-indigo-200",
                )}
              />
            </button>
          );
        })}
      </div>
      <p aria-live="polite" className="text-xs text-text-muted">
        {value > 0
          ? `${toPersianDigits(value)} ${messages.components.rating.star}، ${messages.components.rating.selected}`
          : messages.components.rating.star}
      </p>
    </fieldset>
  );
}
