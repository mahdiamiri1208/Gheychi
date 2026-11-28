"use client";

import { Phone } from "lucide-react";
import type { FocusEventHandler } from "react";
import { Input, type InputProps } from "@/components/ui/Input";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { normalizePhone } from "@/utils/phone";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";

export interface PhoneNumberInputProps extends Omit<
  InputProps,
  "value" | "onChange" | "onBlur" | "dir" | "type" | "inputMode"
> {
  value: string;
  onChange: (value: string) => void;
  onNormalizedChange?: (normalizedValue: string | null) => void;
  onBlur?: FocusEventHandler<HTMLInputElement>;
}

function sanitizePhoneInput(value: string) {
  return toPersianDigits(toLatinDigits(value).replace(/[^\d+()\s-]/g, ""));
}

export function PhoneNumberInput({
  value,
  onChange,
  onNormalizedChange,
  onBlur,
  label = messages.auth.phoneLabel,
  ...props
}: PhoneNumberInputProps) {
  return (
    <Input
      {...props}
      label={label}
      type="tel"
      dir="ltr"
      inputMode="tel"
      autoComplete="tel"
      placeholder={props.placeholder ?? messages.auth.phonePlaceholder}
      startIcon={<Phone className="size-4" />}
      value={value}
      onChange={(event) => {
        const nextValue = sanitizePhoneInput(event.target.value);
        onChange(nextValue);
        onNormalizedChange?.(normalizePhone(nextValue));
      }}
      onBlur={(event) => {
        const normalized = normalizePhone(value);
        if (normalized) onChange(toPersianDigits(normalized));
        onNormalizedChange?.(normalized);
        onBlur?.(event);
      }}
      className={cn("text-start tabular-nums", props.className)}
    />
  );
}
