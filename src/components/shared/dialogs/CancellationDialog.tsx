"use client";

import { Ban } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/Dialog";
import { Textarea } from "@/components/ui/Textarea";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";

export interface CancellationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentSummary?: ReactNode;
  requireReason?: boolean;
  pending?: boolean;
  onSubmit: (reason: string) => void;
}

export function CancellationDialog({
  open,
  onOpenChange,
  appointmentSummary,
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
