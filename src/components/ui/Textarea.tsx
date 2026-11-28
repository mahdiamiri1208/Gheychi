"use client";

import { forwardRef, type TextareaHTMLAttributes } from "react";
import { useId } from "react";
import { cn } from "@/utils/cn";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  description?: string;
  error?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      id,
      label,
      description,
      error,
      containerClassName,
      className,
      required,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const descriptionId = `${textareaId}-description`;
    const errorId = `${textareaId}-error`;

    return (
      <div className={cn("space-y-2", containerClassName)}>
        {label ? (
          <label
            htmlFor={textareaId}
            className="block text-sm font-semibold text-text-strong"
          >
            {label}
            {required ? <span className="ms-1 text-danger">*</span> : null}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          required={required}
          className={cn(
            "min-h-28 w-full resize-y rounded-2xl border border-border bg-surface px-4 py-3 text-sm leading-6 text-text-strong shadow-sm transition-colors placeholder:text-text-muted/80 hover:border-indigo-300 focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 disabled:cursor-not-allowed disabled:bg-indigo-50 disabled:opacity-70",
            error && "border-danger focus:border-danger focus:ring-danger/15",
            className,
          )}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            cn(description && descriptionId, error && errorId) || undefined
          }
          {...props}
        />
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
  },
);
