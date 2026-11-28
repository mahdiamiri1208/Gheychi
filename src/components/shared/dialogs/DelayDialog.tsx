"use client";

import { Clock3, TimerReset } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { messages } from "@/messages/fa";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";
import { addMinutesToTime } from "@/utils/time";

export interface DelayDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  scheduledTime: string;
  currentDelayMinutes?: number;
  pending?: boolean;
  onSubmit: (delayMinutes: number) => void;
  onRemove?: () => void;
}

export function DelayDialog({
  open,
  onOpenChange,
  scheduledTime,
  currentDelayMinutes = 0,
  pending,
  onSubmit,
  onRemove,
}: DelayDialogProps) {
  const [delayInput, setDelayInput] = useState(
    toPersianDigits(currentDelayMinutes || ""),
  );
  const parsedDelay = Number(toLatinDigits(delayInput));
  const valid = Number.isInteger(parsedDelay) && parsedDelay > 0;
  const expectedTime = valid
    ? addMinutesToTime(scheduledTime, parsedDelay)
    : scheduledTime;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (valid && !pending) onSubmit(parsedDelay);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    setDelayInput(toPersianDigits(currentDelayMinutes || ""));
    onOpenChange(nextOpen);
  };

  const handleRemove = () => {
    if (!pending) {
      setDelayInput("");
      onRemove?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        title={messages.booking.delayDialogTitle}
        description={messages.components.dialogs.delayDescription}
        footer={
          <>
            {currentDelayMinutes > 0 && onRemove ? (
              <Button
                type="button"
                variant="ghost"
                withArrow={false}
                disabled={pending}
                onClick={handleRemove}
              >
                {messages.components.dialogs.removeDelay}
              </Button>
            ) : null}
            <Button
              type="submit"
              form="delay-dialog-form"
              loading={pending}
              disabled={!valid}
              withArrow={false}
            >
              {pending
                ? messages.components.dialogs.saving
                : currentDelayMinutes > 0
                  ? messages.components.dialogs.updateDelay
                  : messages.components.dialogs.announceDelay}
            </Button>
          </>
        }
      >
        <form
          id="delay-dialog-form"
          onSubmit={handleSubmit}
          className="space-y-5"
        >
          <Input
            type="text"
            inputMode="numeric"
            dir="ltr"
            required
            label={messages.components.dialogs.delayMinutes}
            placeholder={messages.components.dialogs.delayPlaceholder}
            value={delayInput}
            onChange={(event) =>
              setDelayInput(
                toPersianDigits(
                  toLatinDigits(event.target.value).replace(/\D/g, ""),
                ),
              )
            }
            error={
              delayInput && !valid ? messages.errors.INVALID_DELAY : undefined
            }
            startIcon={<Clock3 className="size-4" />}
          />
          <div className="grid gap-3 rounded-2xl bg-indigo-50 p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-text-muted">
                {messages.booking.scheduledStart}
              </p>
              <p
                dir="ltr"
                className="mt-1 w-fit font-bold tabular-nums text-text-strong"
              >
                {toPersianDigits(scheduledTime)}
              </p>
            </div>
            <div>
              <p className="text-xs text-text-muted">
                {messages.components.dialogs.delayPreview}
              </p>
              <p
                dir="ltr"
                className="mt-1 flex w-fit items-center gap-2 font-bold tabular-nums text-indigo-900"
              >
                <TimerReset aria-hidden="true" className="size-4" />
                {toPersianDigits(expectedTime)}
              </p>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
