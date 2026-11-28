"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { notify } from "@/components/ui/Toast";
import { RatingStars } from "@/components/shared/forms/RatingStars";
import type { DomainErrorCode } from "@/domain/result";
import type { Appointment, RaterType } from "@/domain/types";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { formatJalaliDate } from "@/utils/jalali";

export interface RatingDialogProps {
  appointment: Appointment;
  raterType: RaterType;
  raterId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export function RatingDialog({
  appointment,
  raterType,
  raterId,
  open,
  onOpenChange,
  onSuccess,
}: RatingDialogProps) {
  const formId = useId();
  const [rating, setRating] = useState(0);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const isCustomer = raterType === "CUSTOMER";
  const validRating = Number.isInteger(rating) && rating >= 1 && rating <= 5;
  const customerName =
    appointment.customerName ?? appointment.guestName ?? messages.nav.customer;

  useEffect(() => {
    if (open) {
      setRating(0);
      setError(null);
    }
  }, [open, appointment.id, raterId, raterType]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (pending) return;
    if (nextOpen) {
      setRating(0);
      setError(null);
    }
    onOpenChange(nextOpen);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (!validRating) {
      setError("INVALID_RATING");
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result = services.ratings.submit({
        appointmentId: appointment.id,
        raterId,
        raterType,
        rating,
      });

      if (!result.ok) {
        setError(result.error);
        notify({ title: messages.errors[result.error], tone: "error" });
        return;
      }

      onOpenChange(false);
      notify({
        title: isCustomer
          ? messages.ratings.customerSuccess
          : messages.ratings.barberSuccess,
        tone: "success",
      });
      onSuccess?.();
    } catch {
      setError("INVALID_INPUT");
      notify({ title: messages.errors.INVALID_INPUT, tone: "error" });
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        title={
          isCustomer
            ? messages.ratings.customerTitle
            : messages.ratings.barberTitle
        }
        description={
          isCustomer
            ? messages.ratings.customerDescription
            : messages.ratings.barberDescription
        }
        showCloseButton={!pending}
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              withArrow={false}
              disabled={pending}
              onClick={() => handleOpenChange(false)}
            >
              {messages.common.cancel}
            </Button>
            <Button
              type="submit"
              form={formId}
              loading={pending}
              disabled={!validRating}
              withArrow={false}
            >
              {pending
                ? messages.components.dialogs.saving
                : messages.ratings.submit}
            </Button>
          </>
        }
      >
        <div className="space-y-5">
          <dl className="grid gap-3 rounded-2xl bg-surface-soft p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-text-muted">{messages.customer.barber}</dt>
              <dd className="mt-1 font-semibold text-text-strong">
                {appointment.barberName}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">{messages.nav.customer}</dt>
              <dd className="mt-1 font-semibold text-text-strong">
                {customerName}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">
                {messages.components.appointment.service}
              </dt>
              <dd className="mt-1 font-semibold text-text-strong">
                {appointment.serviceName}
              </dd>
            </div>
            <div>
              <dt className="text-text-muted">
                {messages.barber.appointments.date}
              </dt>
              <dd className="mt-1 font-semibold text-text-strong">
                {formatJalaliDate(appointment.date)}
              </dd>
            </div>
          </dl>

          <form id={formId} onSubmit={handleSubmit} className="space-y-4">
            <RatingStars
              value={rating}
              onChange={setRating}
              disabled={pending}
              size="lg"
            />
            {error ? (
              <p
                role="alert"
                className="rounded-2xl bg-danger/5 p-3 text-sm font-medium text-danger"
              >
                {messages.errors[error]}
              </p>
            ) : null}
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
