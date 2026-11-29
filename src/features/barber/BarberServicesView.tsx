"use client";

import { useState, type FormEvent } from "react";
import { Pencil, Plus, Scissors, Trash2 } from "lucide-react";
import {
  ResponsiveDataTable,
  type DataTableColumn,
} from "@/components/shared/forms/ResponsiveDataTable";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { notify } from "@/components/ui/Toast";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { DomainErrorCode } from "@/domain/result";
import type { Service } from "@/domain/types";
import {
  formatDuration,
  formatPrice,
  toLatinDigits,
  toPersianDigits,
} from "@/utils/persian";
import { BarberPageHeader } from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

const durationOptions = Array.from(
  { length: 12 },
  (_, index) => (index + 1) * policy.SLOT_MINUTES,
);

export function BarberServicesView() {
  const { data, refresh } = useBarberWorkspace();
  const [editor, setEditor] = useState<Service | "new" | null>(null);
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(String(policy.SLOT_MINUTES));
  const [price, setPrice] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const copy = messages.barber.services;

  const openEditor = (service: Service | "new") => {
    setEditor(service);
    setName(service === "new" ? "" : service.name);
    setDuration(
      service === "new"
        ? String(policy.SLOT_MINUTES)
        : String(service.durationMinutes),
    );
    setPrice(service === "new" ? "" : String(service.price));
    setError(null);
  };

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !editor) return;
    const numericPrice = Number(toLatinDigits(price).replace(/[^\d-]/g, ""));
    if (
      !name.trim() ||
      Number(duration) % policy.SLOT_MINUTES !== 0 ||
      !Number.isInteger(numericPrice)
    ) {
      setError("SERVICE_INVALID");
      return;
    }
    setPending(true);
    setError(null);
    const result =
      editor === "new"
        ? services.services.create({
            barberId: data.barber.id,
            service: {
              id: `svc-${globalThis.crypto.randomUUID()}`,
              barberId: data.barber.id,
              name: name.trim(),
              durationMinutes: Number(duration),
              price: numericPrice,
            },
          })
        : services.services.update({
            serviceId: editor.id,
            barberId: data.barber.id,
            patch: {
              name: name.trim(),
              durationMinutes: Number(duration),
              price: numericPrice,
            },
          });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    notify({
      title: editor === "new" ? copy.createSuccess : copy.updateSuccess,
    });
    setEditor(null);
    refresh();
  };

  const remove = () => {
    if (!deleting || deletePending) return;
    setDeletePending(true);
    const result = services.services.delete(deleting.id, data.barber.id);
    setDeletePending(false);
    if (!result.ok) {
      notify({
        title:
          result.error === "SCHEDULE_CONFLICT"
            ? copy.conflict
            : messages.errors[result.error],
        tone: "error",
      });
      return;
    }
    notify({ title: copy.deleteSuccess });
    setDeleting(null);
    refresh();
  };

  const columns: DataTableColumn<Service>[] = [
    {
      key: "name",
      header: copy.name,
      cell: (service) => (
        <span className="font-bold text-text-strong">{service.name}</span>
      ),
    },
    {
      key: "duration",
      header: copy.duration,
      cell: (service) => formatDuration(service.durationMinutes),
    },
    {
      key: "price",
      header: copy.price,
      cell: (service) => formatPrice(service.price),
    },
    {
      key: "actions",
      header: messages.barber.appointments.actions,
      cell: (service) => (
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            withArrow={false}
            onClick={() => openEditor(service)}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {copy.edit}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            withArrow={false}
            onClick={() => setDeleting(service)}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {messages.common.delete}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button type="button" onClick={() => openEditor("new")}>
            <Plus aria-hidden="true" className="size-4" />
            {copy.add}
          </Button>
        }
      />

      <ResponsiveDataTable
        data={data.services}
        columns={columns}
        getRowId={(service) => service.id}
        caption={copy.title}
        emptyState={
          <EmptyState
            title={copy.empty}
            description={copy.emptyDescription}
            icon={<Scissors aria-hidden="true" className="size-6" />}
          />
        }
        renderMobileCard={(service) => (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-bold text-text-strong">{service.name}</h2>
                <p className="mt-1 text-xs text-text-muted">
                  {formatDuration(service.durationMinutes)}
                </p>
              </div>
              <span className="font-bold text-indigo-900">
                {formatPrice(service.price)}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                withArrow={false}
                onClick={() => openEditor(service)}
              >
                {copy.edit}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                withArrow={false}
                onClick={() => setDeleting(service)}
              >
                {messages.common.delete}
              </Button>
            </div>
          </div>
        )}
      />

      <Dialog
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
      >
        <DialogContent
          title={editor === "new" ? copy.add : copy.edit}
          description={copy.description}
          footer={
            <>
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  withArrow={false}
                  disabled={pending}
                >
                  {messages.common.cancel}
                </Button>
              </DialogClose>
              <Button
                type="submit"
                form="barber-service-form"
                loading={pending}
                withArrow={false}
              >
                {copy.save}
              </Button>
            </>
          }
        >
          <form id="barber-service-form" onSubmit={save} className="space-y-4">
            <Input
              label={copy.name}
              placeholder={copy.namePlaceholder}
              value={name}
              required
              disabled={pending}
              onChange={(event) => setName(event.target.value)}
            />
            <Select
              label={copy.duration}
              description={copy.durationHint}
              value={duration}
              disabled={pending}
              options={durationOptions.map((value) => ({
                value: String(value),
                label: formatDuration(value),
              }))}
              onValueChange={setDuration}
            />
            <Input
              label={copy.price}
              description={copy.currencyHint}
              value={toPersianDigits(price)}
              inputMode="numeric"
              dir="ltr"
              required
              disabled={pending}
              error={
                error === "SERVICE_INVALID"
                  ? messages.validation.priceInvalid
                  : undefined
              }
              onChange={(event) =>
                setPrice(
                  toLatinDigits(event.target.value).replace(/[^\d-]/g, ""),
                )
              }
            />
            {error && error !== "SERVICE_INVALID" ? (
              <p
                role="alert"
                className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
              >
                {error === "SCHEDULE_CONFLICT"
                  ? copy.conflict
                  : messages.errors[error]}
              </p>
            ) : null}
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={copy.deleteTitle}
        description={copy.deleteDescription}
        confirmLabel={messages.common.delete}
        tone="danger"
        pending={deletePending}
        onConfirm={remove}
      />
    </div>
  );
}
