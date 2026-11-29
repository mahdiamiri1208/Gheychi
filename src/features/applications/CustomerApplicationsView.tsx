"use client";

import { CheckCircle2, Clock3, Plus, XCircle } from "lucide-react";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { ApplicationStatus, Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { useSessionStore } from "@/store/session";
import { ApplicationCard } from "./ApplicationCard";
import { ReauthenticateButton } from "./ReauthenticateButton";
import { useBarberApplications } from "./useBarberApplications";

export function CustomerApplicationsView() {
  const state = useBarberApplications();
  const session = useSessionStore((store) => store.session);
  const copy = messages.applications;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
            {copy.title}
          </h1>
          <p className="text-sm leading-7 text-text-muted">
            {copy.description}
          </p>
        </div>
        <Button asChild withArrow={false}>
          <Link href={routes.customer.becomeABarber}>
            <Plus aria-hidden="true" className="size-4" />
            {copy.reapply}
          </Link>
        </Button>
      </header>

      {state.status === "loading" ? <LoadingSkeleton rows={3} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "ready" && state.data.applications.length === 0 ? (
        <EmptyState
          title={copy.emptyTitle}
          description={copy.emptyDescription}
          action={
            <Button asChild withArrow={false}>
              <Link href={routes.customer.becomeABarber}>{copy.submit}</Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "ready"
        ? state.data.applications.map((application) => (
            <ApplicationCard
              key={application.id}
              application={application}
              actions={
                application.status === ApplicationStatus.REJECTED ? (
                  <Button asChild variant="outline" withArrow={false}>
                    <Link href={routes.customer.becomeABarber}>
                      {copy.reapply}
                    </Link>
                  </Button>
                ) : undefined
              }
            >
              <ApplicationStatusMessage
                status={application.status}
                hasActiveBarber={Boolean(
                  session?.activeSessionRoles.includes(Role.BARBER),
                )}
              />
            </ApplicationCard>
          ))
        : null}
    </div>
  );
}

function ApplicationStatusMessage({
  status,
  hasActiveBarber,
}: {
  status: ApplicationStatus;
  hasActiveBarber: boolean;
}) {
  const copy = messages.applications;
  if (status === ApplicationStatus.PENDING) {
    return (
      <div className="flex items-start gap-3 rounded-2xl bg-warning-soft p-4 text-warning">
        <Clock3 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-bold">{copy.pendingTitle}</p>
          <p className="mt-1 text-sm leading-6">{copy.pendingDescription}</p>
        </div>
      </div>
    );
  }
  if (status === ApplicationStatus.APPROVED) {
    return (
      <div className="space-y-4 rounded-2xl bg-success-soft p-4 text-success">
        <div className="flex items-start gap-3">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <p className="font-bold">{copy.approvedTitle}</p>
            <p className="mt-1 text-sm leading-6">{copy.approvedDescription}</p>
          </div>
        </div>
        {hasActiveBarber ? (
          <Button asChild variant="outline" withArrow={false}>
            <Link href={routes.barber.dashboard}>{copy.goWorkspace}</Link>
          </Button>
        ) : (
          <ReauthenticateButton returnTo={routes.customer.applications} />
        )}
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-danger">
      <XCircle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-bold">{copy.rejectedTitle}</p>
        <p className="mt-1 text-sm leading-6">{copy.rejectedDescription}</p>
      </div>
    </div>
  );
}
