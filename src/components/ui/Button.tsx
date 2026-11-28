import { cva, type VariantProps } from "class-variance-authority";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import {
  Children,
  cloneElement,
  forwardRef,
  isValidElement,
  type ButtonHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
} from "react";
import { cn } from "@/utils/cn";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
  {
    variants: {
      variant: {
        primary: "bg-indigo-900 text-white shadow-soft hover:bg-indigo-800",
        secondary: "bg-indigo-100 text-indigo-900 hover:bg-indigo-200",
        outline:
          "border border-indigo-200 bg-surface text-indigo-900 hover:bg-indigo-50",
        ghost:
          "bg-transparent text-text-body hover:bg-indigo-50 hover:text-indigo-900",
        danger: "bg-danger text-white hover:bg-danger/90",
        soft: "bg-surface-soft text-indigo-900 hover:bg-indigo-100",
      },
      size: {
        sm: "min-h-11 px-4 text-xs",
        md: "min-h-11 px-5 text-sm",
        lg: "min-h-12 px-6 text-base",
        icon: "size-11 p-0",
      },
      fullWidth: {
        true: "w-full",
        false: "w-auto",
      },
    },
    defaultVariants: { variant: "primary", size: "md", fullWidth: false },
  },
);

export interface ButtonProps
  extends
    ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  withArrow?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      className,
      variant,
      size,
      fullWidth,
      asChild = false,
      loading = false,
      withArrow,
      disabled,
      children,
      ...props
    },
    ref,
  ) {
    const child = asChild ? Children.only(children) : null;
    const element = isValidElement(child)
      ? (child as ReactElement<
          ButtonHTMLAttributes<HTMLButtonElement> &
            RefAttributes<HTMLButtonElement>
        >)
      : null;
    const contentChildren = element ? element.props.children : children;
    const showArrow =
      withArrow ?? (variant === "primary" && size !== "icon" && !loading);
    const content: ReactNode = (
      <>
        {loading ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : null}
        {contentChildren}
        {showArrow ? (
          <span
            aria-hidden="true"
            className={cn(
              "inline-flex size-7 shrink-0 items-center justify-center rounded-full",
              variant === "primary"
                ? "bg-white/15 text-white"
                : "bg-indigo-100 text-indigo-900",
            )}
          >
            <ArrowLeft className="size-4" />
          </span>
        ) : null}
      </>
    );

    if (asChild && element) {
      return cloneElement(
        element,
        {
          ...props,
          ref,
          className: cn(
            buttonVariants({ variant, size, fullWidth }),
            element.props.className,
            className,
          ),
          disabled: undefined,
          "aria-busy": loading || undefined,
        },
        content,
      );
    }

    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, fullWidth }), className)}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {content}
      </button>
    );
  },
);

export { buttonVariants };
