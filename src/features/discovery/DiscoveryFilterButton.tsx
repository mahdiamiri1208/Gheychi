"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/Dialog";
import { messages } from "@/messages/fa";

export function DiscoveryFilterButton() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="outline"
          aria-label={messages.common.filters}
          withArrow={false}
          className="shrink-0 rounded-full"
        >
          <SlidersHorizontal aria-hidden="true" className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent
        title={messages.common.filters}
        description={messages.public.filterHint}
        size="sm"
        footer={
          <DialogClose asChild>
            <Button type="button" withArrow={false}>
              {messages.common.close}
            </Button>
          </DialogClose>
        }
      >
        <div className="rounded-2xl bg-indigo-50 p-4 text-sm leading-7 text-text-body">
          <p>{messages.public.filterHint}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
