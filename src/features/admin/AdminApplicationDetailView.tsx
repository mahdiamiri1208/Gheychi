"use client";

import { ArrowRight, FileQuestion, LockKeyhole } from "lucide-react";
import Link from "next/link";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { ApplicationStatus } from "@/domain/types";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "@/utils/persian";
import { ApplicationCard } from "../applications/ApplicationCard";
import { ApplicationReviewActions } from "./ApplicationReviewActions";
import { useAdminApplication } from "./useAdminApplications";

export function AdminApplicationDetailView({
  applicationId,
}: {
  applicationId: string;
}) {
  const state = useAdminApplication(applicationId);
  const copy = messages.admin;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <header className="space-y-3">
        <Link
          href={routes.admin.applications}
          className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          {messages.common.back}
        </Link>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
            {copy.detailsTitle}
          </h1>
          <p className="text-sm leading-7 text-text-muted">
            {copy.detailsDescription}
          </p>
        </div>
      </header>

      {state.status === "loading" ? <LoadingSkeleton rows={3} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "ready" && !state.application ? (
        <EmptyState
          title={messages.common.notFound}
          description={messages.common.notFoundDescription}
          icon={<FileQuestion aria-hidden="true" className="size-6" />}
          action={
            <Button asChild variant="outline" withArrow={false}>
              <Link href={routes.admin.applications}>
                {copy.applicationsTitle}
              </Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "ready" && state.application ? (
        <ApplicationCard
          application={state.application}
          applicantPhone={state.application.applicantPhone}
          actions={
            state.application.status === ApplicationStatus.PENDING ? (
              <ApplicationReviewActions application={state.application} />
            ) : undefined
          }
        >
          <div className="rounded-2xl bg-indigo-50 p-4">
            <p className="text-xs text-text-muted">{copy.applicantId}</p>
            <p
              className="mt-1 break-all font-semibold text-text-strong"
              dir="ltr"
            >
              {toPersianDigits(state.application.userId)}
            </p>
          </div>
          {state.application.status !== ApplicationStatus.PENDING ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl bg-surface-soft p-4 text-sm leading-6 text-text-muted"
            >
              <LockKeyhole
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
              />
              {copy.reviewedReadOnly}
            </div>
          ) : null}
        </ApplicationCard>
      ) : null}
    </div>
  );
}
