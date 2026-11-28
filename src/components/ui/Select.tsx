"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { useId } from "react";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: readonly SelectOption[];
  label?: string;
  description?: string;
  error?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  name?: string;
  id?: string;
  className?: string;
  containerClassName?: string;
}

export function Select({
  value,
  onValueChange,
  options,
  label,
  description,
  error,
  placeholder = messages.components.fields.selectPlaceholder,
  disabled,
  required,
  name,
  id,
  className,
  containerClassName,
}: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const descriptionId = `${selectId}-description`;
  const errorId = `${selectId}-error`;

  return (
    <div className={cn("space-y-2", containerClassName)}>
      {label ? (
        <label
          htmlFor={selectId}
          className="block text-sm font-semibold text-text-strong"
        >
          {label}
          {required ? <span className="ms-1 text-danger">*</span> : null}
        </label>
      ) : null}
      <SelectPrimitive.Root
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        name={name}
        required={required}
      >
        <SelectPrimitive.Trigger
          id={selectId}
          dir="rtl"
          className={cn(
            "flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-2 text-sm text-text-strong shadow-sm transition-colors hover:border-indigo-300 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:bg-indigo-50 disabled:opacity-70 data-[placeholder]:text-text-muted",
            error && "border-danger focus:border-danger focus:ring-danger/15",
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            cn(description && descriptionId, error && errorId) || undefined
          }
        >
          <span className="truncate">
            <SelectPrimitive.Value placeholder={placeholder} />
          </span>
          <SelectPrimitive.Icon>
            <ChevronDown
              aria-hidden="true"
              className="size-4 shrink-0 text-text-muted"
            />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            dir="rtl"
            position="popper"
            sideOffset={8}
            className="z-50 max-h-72 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-2xl border border-border bg-surface p-2 text-text-body shadow-soft"
          >
            <SelectPrimitive.Viewport>
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="relative flex min-h-11 cursor-pointer select-none items-center rounded-xl pe-9 ps-3 text-sm outline-none transition-colors data-[highlighted]:bg-indigo-50 data-[highlighted]:text-indigo-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
                >
                  <SelectPrimitive.ItemText>
                    {option.label}
                  </SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator className="absolute end-3">
                    <Check
                      aria-hidden="true"
                      className="size-4 text-indigo-700"
                    />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {description && !error ? (
        <p id={descriptionId} className="text-xs leading-5 text-text-muted">
          {description}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="text-xs font-medium leading-5 text-danger"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
