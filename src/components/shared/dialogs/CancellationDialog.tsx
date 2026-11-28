"use client";

import { Ban, Info } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import type { CancellationClassification } from "@/domain/types";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Textarea";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";

export interface CancellationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentSummary?: ReactNode;
  classification?: CancellationClassification;
  classificationDescription?: string;
  noFeeNote?: string;
  error?: string;
  requireReason?: boolean;
  pending?: boolean;
  onSubmit: (reason: string) => void;
}

export function CancellationDialog({
  open,
  onOpenChange,
  appointmentSummary,
  classification,
  classificationDescription,
  noFeeNote,
  error,
  requireReason = false,
  pending,
  onSubmit,
}: CancellationDialogProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const trimmedReason = String(
      formData.get("cancellationReason") ?? "",
    ).trim();
    if (!pending && (!requireReason || trimmedReason)) onSubmit(trimmedReason);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={messages.booking.cancellationDialogTitle}
        description={messages.components.dialogs.cancellationDescription}
        size="sm"
        footer={
          <>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                withArrow={false}
                disabled={pending}
              >
                {messages.components.dialogs.keepAppointment}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              form="cancellation-dialog-form"
              variant="danger"
              loading={pending}
              disabled={pending}
              withArrow={false}
            >
              {pending
                ? messages.components.dialogs.saving
                : messages.components.dialogs.confirmCancellation}
            </Button>
          </>
        }
      >
        <form
          id="cancellation-dialog-form"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          {appointmentSummary ? (
            <div className="rounded-2xl border border-indigo-100 bg-surface-soft p-4 text-sm">
              {appointmentSummary}
            </div>
          ) : null}
          <div className="flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-danger">
            <Ban aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <p className="text-sm leading-6">
              {messages.components.dialogs.cancellationDescription}
            </p>
          </div>
          {classification ? (
            <div
              aria-live="polite"
              className="space-y-3 rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-950"
            >
              <div className="flex items-start gap-3">
                <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-indigo-700">
                    {messages.customer.cancellationClassification}
                  </p>
                  <p className="mt-1 font-bold">
                    {messages.statuses.cancellation[classification]}
                  </p>
                </div>
              </div>
              {classificationDescription ? (
                <p className="text-sm leading-6 text-text-body">
                  {classificationDescription}
                </p>
              ) : null}
              {noFeeNote ? (
                <p className="rounded-xl bg-surface p-3 text-xs leading-5 text-text-muted">
                  {noFeeNote}
                </p>
              ) : null}
            </div>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="text-sm font-medium leading-6 text-danger"
            >
              {error}
            </p>
          ) : null}
          {requireReason ? (
            <Textarea
              label={messages.components.dialogs.cancellationReason}
              placeholder={
                messages.components.dialogs.cancellationReasonPlaceholder
              }
              name="cancellationReason"
              maxLength={policy.MAX_CANCELLATION_REASON_LENGTH}
              required
              disabled={pending}
            />
          ) : null}
        </form>
      </DialogContent>
    </Dialog>
  );
}
