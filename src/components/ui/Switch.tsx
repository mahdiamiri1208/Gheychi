"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import { useId, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  "aria-label"?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  disabled,
  required,
  name,
  id,
  className,
  "aria-label": ariaLabel,
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? generatedId;
  const descriptionId = `${switchId}-description`;

  return (
    <div
      className={cn(
        "flex min-h-11 items-start justify-between gap-4",
        className,
      )}
    >
      <div className="space-y-1">
        {label ? (
          <label
            htmlFor={switchId}
            className="block cursor-pointer text-sm font-semibold text-text-strong"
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
      <SwitchPrimitive.Root
        id={switchId}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        required={required}
        name={name}
        aria-label={label ? undefined : ariaLabel}
        aria-describedby={description ? descriptionId : undefined}
        className="relative mt-0.5 inline-flex h-11 w-12 shrink-0 cursor-pointer items-center justify-start rounded-full p-0.5 transition-colors before:pointer-events-none before:absolute before:inset-y-0 before:mx-auto before:h-7 before:w-full before:rounded-full before:bg-border before:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=checked]:justify-end data-[state=checked]:before:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <SwitchPrimitive.Thumb className="relative z-10 size-5 rounded-full bg-white shadow-sm" />
      </SwitchPrimitive.Root>
    </div>
  );
}
