"use client";

import { Check, X } from "lucide-react";
import { useRef, useState } from "react";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Textarea";
import { notify } from "@/components/ui/Toast";
import { ApplicationStatus } from "@/domain/types";
import type { DomainErrorCode } from "@/domain/result";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useSessionStore } from "@/store/session";
import type { AdminBarberApplication } from "@/services/barber-application.service";
import { formatApplicationHours } from "../applications/format";

export function ApplicationReviewActions({
  application,
  onReviewed,
  compact = false,
}: {
  application: AdminBarberApplication;
  onReviewed?: () => void;
  compact?: boolean;
}) {
  const session = useSessionStore((store) => store.session);
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED" | null>(
    null,
  );
  const [note, setNote] = useState("");
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const [pending, setPending] = useState(false);
  const submitLock = useRef(false);
  const copy = messages.admin;

  if (application.status !== ApplicationStatus.PENDING || !session) return null;

  const close = () => {
    if (pending) return;
    setDecision(null);
    setNote("");
    setError(null);
  };

  const review = () => {
    if (!decision || pending || submitLock.current) return;
    const trimmedNote = note.trim();
    if (decision === "REJECTED" && !trimmedNote) {
      setError("APPLICATION_INVALID");
      return;
    }
    submitLock.current = true;
    setPending(true);
    setError(null);
    const result =
      decision === "APPROVED"
        ? services.applications.review(
            {
              applicationId: application.id,
              decision,
              barberId: `barber-${globalThis.crypto.randomUUID()}`,
            },
            session,
          )
        : services.applications.review(
            {
              applicationId: application.id,
              decision,
              reviewNote: trimmedNote,
            },
            session,
          );
    setPending(false);
    submitLock.current = false;
    if (!result.ok) {
      setError(result.error);
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    const approved = decision === "APPROVED";
    setDecision(null);
    setNote("");
    notify({
      title: approved ? copy.approveSuccess : copy.rejectSuccess,
      tone: "success",
    });
    onReviewed?.();
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size={compact ? "sm" : "md"}
          variant="outline"
          withArrow={false}
          onClick={() => {
            setError(null);
            setDecision("APPROVED");
          }}
        >
          <Check aria-hidden="true" className="size-4" />
          {copy.approve}
        </Button>
        <Button
          type="button"
          size={compact ? "sm" : "md"}
          variant="danger"
          withArrow={false}
          onClick={() => {
            setError(null);
            setNote("");
            setDecision("REJECTED");
          }}
        >
          <X aria-hidden="true" className="size-4" />
          {copy.reject}
        </Button>
      </div>

      <ConfirmationDialog
        open={decision === "APPROVED"}
        onOpenChange={(open) => !open && close()}
        title={copy.approveTitle}
        description={copy.approveDescription}
        confirmLabel={copy.approveConfirm}
        pending={pending}
        onConfirm={review}
      >
        <p className="break-words text-sm font-semibold leading-6 text-text-strong">
          {application.name} ·{" "}
          {formatApplicationHours(
            application.workStartTime,
            application.workEndTime,
          )}
        </p>
        {error ? <ReviewError error={error} /> : null}
      </ConfirmationDialog>

      <ConfirmationDialog
        open={decision === "REJECTED"}
        onOpenChange={(open) => !open && close()}
        title={copy.rejectTitle}
        description={copy.rejectDescription}
        confirmLabel={copy.rejectConfirm}
        tone="danger"
        pending={pending}
        onConfirm={review}
      >
        <Textarea
          label={copy.rejectNote}
          placeholder={copy.rejectNotePlaceholder}
          value={note}
          required
          disabled={pending}
          onChange={(event) => {
            setNote(event.target.value);
            setError(null);
          }}
        />
        {error ? <ReviewError error={error} rejecting /> : null}
      </ConfirmationDialog>
    </>
  );
}

function ReviewError({
  error,
  rejecting = false,
}: {
  error: DomainErrorCode;
  rejecting?: boolean;
}) {
  return (
    <p role="alert" className="mt-4 text-sm font-medium leading-6 text-danger">
      {rejecting && error === "APPLICATION_INVALID"
        ? messages.admin.noteRequired
        : messages.errors[error]}
    </p>
  );
}
