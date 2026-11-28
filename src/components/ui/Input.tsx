"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "@/utils/cn";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  description?: string;
  error?: string;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    id,
    label,
    description,
    error,
    startIcon,
    endIcon,
    containerClassName,
    className,
    required,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;

  return (
    <div className={cn("space-y-2", containerClassName)}>
      {label ? (
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-text-strong"
        >
          {label}
          {required ? <span className="ms-1 text-danger">*</span> : null}
        </label>
      ) : null}
      <div className="relative">
        {startIcon ? (
          <span
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          >
            {startIcon}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          required={required}
          className={cn(
            "h-12 w-full rounded-2xl border border-border bg-surface px-4 text-sm text-text-strong shadow-sm transition-colors placeholder:text-text-muted/80 hover:border-indigo-300 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:bg-indigo-50 disabled:opacity-70",
            startIcon && "ps-11",
            endIcon && "pe-11",
            error && "border-danger focus:border-danger focus:ring-danger/15",
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            cn(description && descriptionId, error && errorId) || undefined
          }
          {...props}
        />
        {endIcon ? (
          <span
            className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          >
            {endIcon}
          </span>
        ) : null}
      </div>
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
});
