"use client";

import { ClipboardEvent, KeyboardEvent, useRef } from "react";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";

export interface OTPInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  error?: string;
  autoFocus?: boolean;
  name?: string;
  className?: string;
}

export function OTPInput({
  value,
  onChange,
  onComplete,
  length = policy.OTP_LENGTH,
  disabled,
  invalid,
  error,
  autoFocus,
  name,
  className,
}: OTPInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const normalizedValue = toLatinDigits(value)
    .replace(/\D/g, "")
    .slice(0, length);

  const commit = (nextValue: string) => {
    const next = nextValue.replace(/\D/g, "").slice(0, length);
    onChange(next);
    if (next.length === length) onComplete?.(next);
  };

  const focusAt = (index: number) =>
    inputRefs.current[Math.max(0, Math.min(index, length - 1))]?.focus();

  const handleChange = (index: number, rawValue: string) => {
    const digits = toLatinDigits(rawValue).replace(/\D/g, "");
    if (!digits) {
      commit(
        `${normalizedValue.slice(0, index)}${normalizedValue.slice(index + 1)}`,
      );
      return;
    }
    const next =
      `${normalizedValue.slice(0, index)}${digits}${normalizedValue.slice(index + digits.length)}`.slice(
        0,
        length,
      );
    commit(next);
    focusAt(index + digits.length);
  };

  const handlePaste = (
    event: ClipboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    event.preventDefault();
    const digits = toLatinDigits(event.clipboardData.getData("text"))
      .replace(/\D/g, "")
      .slice(0, length - index);
    if (!digits) return;
    commit(
      `${normalizedValue.slice(0, index)}${digits}${normalizedValue.slice(index + digits.length)}`.slice(
        0,
        length,
      ),
    );
    focusAt(index + digits.length);
  };

  const handleKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (event.key === "Backspace" && !normalizedValue[index]) {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        dir="ltr"
        role="group"
        aria-label={messages.components.otp.group}
        className="flex justify-center gap-2 sm:gap-3"
      >
        {Array.from({ length }, (_, index) => (
          <input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            name={index === 0 ? name : undefined}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            pattern="[0-9۰-۹٠-٩]*"
            maxLength={1}
            autoFocus={autoFocus && index === 0}
            disabled={disabled}
            value={toPersianDigits(normalizedValue[index] ?? "")}
            onChange={(event) => handleChange(index, event.target.value)}
            onPaste={(event) => handlePaste(event, index)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            aria-label={`${messages.components.otp.label}، ${messages.components.otp.digit} ${toPersianDigits(index + 1)}`}
            aria-invalid={invalid || undefined}
            className={cn(
              "size-12 rounded-2xl border border-indigo-200 bg-surface text-center text-xl font-bold tabular-nums text-text-strong shadow-sm transition-colors placeholder:text-text-muted focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:bg-indigo-50 disabled:opacity-60 sm:size-14",
              invalid &&
                "border-danger focus:border-danger focus:ring-danger/15",
            )}
          />
        ))}
      </div>
      {error ? (
        <p role="alert" className="text-center text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
