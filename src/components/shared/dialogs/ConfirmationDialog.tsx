"use client";

import { AlertTriangle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/Dialog";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export interface ConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger";
  pending?: boolean;
  onConfirm: () => void;
  children?: ReactNode;
  className?: string;
}

export function ConfirmationDialog({
  open,
  onOpenChange,
  title = messages.components.dialogs.confirmationTitle,
  description = messages.components.dialogs.confirmationDescription,
  confirmLabel = messages.common.confirm,
  cancelLabel = messages.common.cancel,
  tone = "primary",
  pending,
  onConfirm,
  children,
  className,
}: ConfirmationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={title}
        description={description}
        size="sm"
        className={className}
        footer={
          <>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                withArrow={false}
                disabled={pending}
              >
                {cancelLabel}
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant={tone === "danger" ? "danger" : "primary"}
              loading={pending}
              onClick={onConfirm}
              withArrow={false}
            >
              {pending ? messages.components.dialogs.saving : confirmLabel}
            </Button>
          </>
        }
      >
        <div
          className={cn(
            "flex items-start gap-3 rounded-2xl p-4",
            tone === "danger"
              ? "bg-danger-soft text-danger"
              : "bg-indigo-50 text-indigo-900",
          )}
        >
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0"
          />
          <p className="text-sm leading-6">
            {tone === "danger"
              ? messages.components.dialogs.destructiveDescription
              : description}
          </p>
        </div>
        {children ? <div className="mt-4">{children}</div> : null}
      </DialogContent>
    </Dialog>
  );
}
