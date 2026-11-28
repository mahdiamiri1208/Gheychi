"use client";

import { Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/Dialog";
import { messages } from "@/messages/fa";

export interface UnsavedChangesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLeave: () => void;
}

export function UnsavedChangesDialog({
  open,
  onOpenChange,
  onLeave,
}: UnsavedChangesDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={messages.components.dialogs.unsavedTitle}
        description={messages.common.unsavedChangesDescription}
        size="sm"
        footer={
          <>
            <DialogClose asChild>
              <Button type="button" variant="ghost" withArrow={false}>
                {messages.common.stay}
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="danger"
              withArrow={false}
              onClick={onLeave}
            >
              {messages.common.leave}
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-3 rounded-2xl bg-warning-soft p-4 text-warning">
          <Save aria-hidden="true" className="size-5 shrink-0" />
          <p className="text-sm font-semibold">
            {messages.common.unsavedChanges}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
