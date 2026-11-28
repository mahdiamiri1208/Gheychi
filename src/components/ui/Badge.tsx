import { cva, type VariantProps } from "class-variance-authority";
import type { HTMLAttributes } from "react";
import { cn } from "@/utils/cn";

const badgeVariants = cva(
  "inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-xs font-semibold leading-none",
  {
    variants: {
      variant: {
        neutral: "bg-indigo-50 text-text-body",
        brand: "bg-indigo-100 text-indigo-900",
        booked: "bg-booked-soft text-booked",
        arrived: "bg-arrived-soft text-arrived",
        completed: "bg-completed-soft text-completed",
        cancelled: "bg-cancelled-soft text-cancelled",
        "no-show": "bg-no-show-soft text-no-show",
        warning: "bg-warning-soft text-warning",
        success: "bg-success-soft text-success",
        danger: "bg-danger-soft text-danger",
        peach: "bg-peach-100 text-indigo-950",
      },
    },
    defaultVariants: { variant: "neutral" },
  },
);

export interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  dot?: boolean;
}

export function Badge({
  className,
  variant,
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot ? (
        <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      ) : null}
      {children}
    </span>
  );
}

export { badgeVariants };
