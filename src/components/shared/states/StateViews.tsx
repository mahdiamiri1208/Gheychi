import {
  AlertTriangle,
  FileQuestion,
  Inbox,
  RefreshCw,
  ShieldX,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title = messages.common.emptyTitle,
  description = messages.common.emptyDescription,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <Card
      className={cn(
        "flex flex-col items-center px-6 py-10 text-center",
        className,
      )}
    >
      <div className="mb-4 inline-flex size-14 items-center justify-center rounded-3xl bg-indigo-50 text-indigo-600">
        {icon ?? <Inbox aria-hidden="true" className="size-6" />}
      </div>
      <h3 className="text-base font-bold text-text-strong">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-text-muted">
        {description}
      </p>
      {action ? <div className="mt-6">{action}</div> : null}
    </Card>
  );
}

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}

export function ErrorState({
  title = messages.common.errorTitle,
  description = messages.common.errorDescription,
  onRetry,
  retrying,
  className,
}: ErrorStateProps) {
  return (
    <Card
      className={cn(
        "flex flex-col items-center px-6 py-10 text-center",
        className,
      )}
      role="alert"
    >
      <div className="mb-4 inline-flex size-14 items-center justify-center rounded-3xl bg-danger-soft text-danger">
        <AlertTriangle aria-hidden="true" className="size-6" />
      </div>
      <h3 className="text-base font-bold text-text-strong">{title}</h3>
      <p className="mt-2 max-w-md text-sm leading-6 text-text-muted">
        {description}
      </p>
      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          className="mt-6"
          loading={retrying}
          onClick={onRetry}
          withArrow={false}
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          {messages.common.retry}
        </Button>
      ) : null}
    </Card>
  );
}

export interface LoadingSkeletonProps {
  variant?: "card" | "list" | "table";
  rows?: number;
  className?: string;
}

export function LoadingSkeleton({
  variant = "card",
  rows = 3,
  className,
}: LoadingSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={messages.common.loading}
      className={cn("space-y-4", className)}
    >
      <span className="sr-only">{messages.common.loading}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className={cn(
            "surface-card",
            variant === "table"
              ? "flex items-center gap-4 p-4"
              : "space-y-4 p-5",
          )}
        >
          {variant === "card" ? (
            <>
              <Skeleton className="h-12 w-12 rounded-2xl" />
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-11 w-full rounded-full" />
            </>
          ) : (
            <>
              <Skeleton className="size-11 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <Skeleton className="h-9 w-20 rounded-full" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function AccessDeniedView({ className }: { className?: string }) {
  return (
    <main
      className={cn(
        "container-page flex min-h-[70vh] items-center justify-center py-12",
        className,
      )}
    >
      <Card className="max-w-lg text-center">
        <div className="mx-auto mb-5 inline-flex size-16 items-center justify-center rounded-3xl bg-warning-soft text-warning">
          <ShieldX aria-hidden="true" className="size-7" />
        </div>
        <h1 className="text-2xl font-bold">{messages.common.accessDenied}</h1>
        <p className="mt-3 text-sm leading-7 text-text-muted">
          {messages.common.accessDeniedDescription}
        </p>
        <Button asChild className="mt-7">
          <Link href={routes.home}>{messages.common.goHome}</Link>
        </Button>
      </Card>
    </main>
  );
}

export function NotFoundView({ className }: { className?: string }) {
  return (
    <main
      className={cn(
        "container-page flex min-h-[70vh] items-center justify-center py-12",
        className,
      )}
    >
      <Card className="max-w-lg text-center">
        <div className="mx-auto mb-5 inline-flex size-16 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-700">
          <FileQuestion aria-hidden="true" className="size-7" />
        </div>
        <h1 className="text-2xl font-bold">{messages.common.notFound}</h1>
        <p className="mt-3 text-sm leading-7 text-text-muted">
          {messages.common.notFoundDescription}
        </p>
        <Button asChild className="mt-7">
          <Link href={routes.home}>{messages.common.goHome}</Link>
        </Button>
      </Card>
    </main>
  );
}
