"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface CheckboxProps {
  checked: boolean | "indeterminate";
  onCheckedChange: (checked: boolean | "indeterminate") => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  value?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  required,
  name,
  value,
  id,
  className,
  "aria-label": ariaLabel,
}: CheckboxProps) {
  const generatedId = useId();
  const checkboxId = id ?? generatedId;
  const descriptionId = `${checkboxId}-description`;

  return (
    <div className={cn("flex min-h-11 items-start gap-3", className)}>
      <CheckboxPrimitive.Root
        id={checkboxId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        required={required}
        name={name}
        value={value}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={description ? descriptionId : undefined}
        className="relative mt-0.5 inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-white transition-colors before:pointer-events-none before:absolute before:size-6 before:rounded-lg before:border before:border-indigo-300 before:bg-surface before:transition-colors hover:before:border-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=checked]:before:border-indigo-900 data-[state=checked]:before:bg-indigo-900 data-[state=indeterminate]:before:border-indigo-900 data-[state=indeterminate]:before:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CheckboxPrimitive.Indicator className="relative z-10">
          {checked === "indeterminate" ? (
            <Minus aria-hidden="true" className="size-4" />
          ) : (
            <Check aria-hidden="true" className="size-4" />
          )}
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label || description ? (
        <div className="space-y-1">
          {label ? (
            <label
              htmlFor={checkboxId}
              className="block cursor-pointer text-sm font-medium leading-6 text-text-strong"
            >
              {label}
            </label>
          ) : null}
          {description ? (
            <p id={descriptionId} className="text-xs leading-5 text-text-muted">
              {description}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
