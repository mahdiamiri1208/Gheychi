import { RotateCcw, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface FilterBarProps {
  children: ReactNode;
  hasActiveFilters?: boolean;
  onReset?: () => void;
  className?: string;
}

export function FilterBar({
  children,
  hasActiveFilters,
  onReset,
  className,
}: FilterBarProps) {
  return (
    <section
      aria-label={messages.common.filters}
      className={cn(
        "rounded-3xl border border-indigo-100 bg-surface p-4 shadow-sm",
        className,
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold text-text-strong">
          <SlidersHorizontal
            aria-hidden="true"
            className="size-4 text-indigo-600"
          />
          {messages.common.filters}
        </h2>
        {hasActiveFilters && onReset ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            withArrow={false}
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {messages.common.clearFilters}
          </Button>
        ) : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{children}</div>
    </section>
  );
}
