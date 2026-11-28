"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const Drawer = DialogPrimitive.Root;
export const DrawerTrigger = DialogPrimitive.Trigger;
export const DrawerClose = DialogPrimitive.Close;

const overlayClassName =
  "fixed inset-0 z-50 bg-indigo-950/45 backdrop-blur-[2px]";

export interface DialogContentProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
  className?: string;
  showCloseButton?: boolean;
}

export function DialogContent({
  title,
  description,
  children,
  footer,
  size = "md",
  className,
  showCloseButton = true,
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClassName} />
      <DialogPrimitive.Content
        dir="rtl"
        className={cn(
          "fixed inset-0 z-50 m-auto h-fit max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-3xl border border-indigo-100 bg-surface p-5 shadow-soft focus:outline-none sm:p-7",
          size === "sm" && "max-w-md",
          size === "lg" && "max-w-2xl",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <DialogPrimitive.Title className="text-xl font-bold leading-8 text-text-strong">
            {title}
          </DialogPrimitive.Title>
          {showCloseButton ? (
            <DialogPrimitive.Close
              aria-label={messages.common.close}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          ) : null}
        </div>
        <DialogPrimitive.Description
          className={cn(
            "mt-2 text-sm leading-6 text-text-muted",
            !description && "sr-only",
          )}
        >
          {description ?? ""}
        </DialogPrimitive.Description>
        <div className="mt-6">{children}</div>
        {footer ? (
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export interface SheetContentProps extends Omit<DialogContentProps, "size"> {
  side?: "start" | "end" | "bottom";
}

export function SheetContent({
  title,
  description,
  children,
  footer,
  side = "end",
  className,
  showCloseButton = true,
}: SheetContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className={overlayClassName} />
      <DialogPrimitive.Content
        dir="rtl"
        className={cn(
          "fixed z-50 flex max-h-[92dvh] flex-col overflow-y-auto border-indigo-100 bg-surface p-5 shadow-soft focus:outline-none sm:p-7",
          side === "start" &&
            "inset-y-0 start-0 h-full w-[min(24rem,90vw)] rounded-e-3xl border-s",
          side === "end" &&
            "inset-y-0 end-0 h-full w-[min(24rem,90vw)] rounded-s-3xl border-e",
          side === "bottom" &&
            "inset-x-0 bottom-0 max-h-[85dvh] w-full rounded-t-3xl border-t",
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <DialogPrimitive.Title className="text-xl font-bold leading-8 text-text-strong">
            {title}
          </DialogPrimitive.Title>
          {showCloseButton ? (
            <DialogPrimitive.Close
              aria-label={messages.common.close}
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-muted transition-colors hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X aria-hidden="true" className="size-5" />
            </DialogPrimitive.Close>
          ) : null}
        </div>
        <DialogPrimitive.Description
          className={cn(
            "mt-2 text-sm leading-6 text-text-muted",
            !description && "sr-only",
          )}
        >
          {description ?? ""}
        </DialogPrimitive.Description>
        <div className="mt-6 flex-1">{children}</div>
        {footer ? (
          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            {footer}
          </div>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const DrawerContent = SheetContent;

export const DialogTitle = DialogPrimitive.Title;
export const DialogDescription = DialogPrimitive.Description;
export const DialogPortal = DialogPrimitive.Portal;
export const DialogOverlay = DialogPrimitive.Overlay;
