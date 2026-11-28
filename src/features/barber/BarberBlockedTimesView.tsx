"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import {
  ResponsiveDataTable,
  type DataTableColumn,
} from "@/components/shared/forms/ResponsiveDataTable";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog, DialogClose, DialogContent } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { PersianDatePicker } from "@/components/ui/calendar/PersianDatePicker";
import { Select } from "@/components/ui/Select";
import { notify } from "@/components/ui/Toast";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { DomainErrorCode } from "@/domain/result";
import type { BlockedTime } from "@/domain/types";
import {
  addDays,
  formatJalaliDate,
  startOfSaturdayWeek,
  weekDayLabel,
  weekDayIndex,
} from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { addMinutesToTime, isoInTehran } from "@/utils/time";
import { BarberPageHeader } from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

interface BlockDraft {
  key: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string;
}

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const minutes = index * 30;
  const value = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return { value, label: toPersianDigits(value) };
});

export function BarberBlockedTimesView({
  initialCreate = false,
  initialDate,
  initialTime,
  editId,
}: {
  initialCreate?: boolean;
  initialDate?: string;
  initialTime?: string;
  editId?: string;
}) {
  const { data, now, refresh } = useBarberWorkspace();
  const today = isoInTehran(now).slice(0, 10);
  const initialBlock = editId
    ? (data.blockedTimes.find((candidate) => candidate.id === editId) ?? null)
    : null;
  const [view, setView] = useState<"list" | "weekly" | "day">("list");
  const [selectedDate, setSelectedDate] = useState(initialDate ?? today);
  const [editor, setEditor] = useState<"single" | "bulk" | null>(
    initialBlock || initialCreate ? "single" : null,
  );
  const [editing, setEditing] = useState<BlockedTime | null>(initialBlock);
  const [date, setDate] = useState(initialBlock?.date ?? initialDate ?? today);
  const [startTime, setStartTime] = useState(
    initialBlock?.startTime ?? initialTime ?? "09:00",
  );
  const [endTime, setEndTime] = useState(
    initialBlock?.endTime ??
      (initialTime ? addMinutesToTime(initialTime, 30) : "10:00"),
  );
  const [reason, setReason] = useState(initialBlock?.reason ?? "");
  const [drafts, setDrafts] = useState<BlockDraft[]>([
    {
      key: "draft-1",
      date: initialDate ?? today,
      startTime: initialTime ?? "09:00",
      endTime: initialTime ? addMinutesToTime(initialTime, 30) : "10:00",
      reason: "",
    },
  ]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const [deleting, setDeleting] = useState<BlockedTime | null>(null);
  const [deletePending, setDeletePending] = useState(false);
  const copy = messages.barber.blockedTimes;

  const sortedBlocks = useMemo(
    () =>
      [...data.blockedTimes].sort(
        (first, second) =>
          first.date.localeCompare(second.date) ||
          first.startTime.localeCompare(second.startTime),
      ),
    [data.blockedTimes],
  );
  const weekStart = startOfSaturdayWeek(selectedDate);
  const weekDates = Array.from({ length: 7 }, (_, index) =>
    addDays(weekStart, index),
  );

  const openSingle = () => {
    setEditing(null);
    setEditor("single");
    setDate(selectedDate);
    setStartTime("09:00");
    setEndTime("10:00");
    setReason("");
    setError(null);
  };

  const openBulk = () => {
    setEditing(null);
    setEditor("bulk");
    setDrafts([
      {
        key: `draft-${globalThis.crypto.randomUUID()}`,
        date: selectedDate,
        startTime: "09:00",
        endTime: "10:00",
        reason: "",
      },
    ]);
    setError(null);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending || !editor) return;
    setPending(true);
    setError(null);
    const result =
      editor === "single"
        ? editing
          ? services.blockedTimes.update({
              blockedTimeId: editing.id,
              barberId: data.barber.id,
              patch: {
                date,
                startTime,
                endTime,
                reason: reason.trim() || null,
              },
            })
          : services.blockedTimes.create({
              barberId: data.barber.id,
              blockedTime: {
                id: `block-${globalThis.crypto.randomUUID()}`,
                barberId: data.barber.id,
                date,
                startTime,
                endTime,
                reason: reason.trim() || null,
              },
            })
        : services.blockedTimes.createMany(
            data.barber.id,
            drafts.map((draft) => ({
              id: `block-${globalThis.crypto.randomUUID()}`,
              barberId: data.barber.id,
              date: draft.date,
              startTime: draft.startTime,
              endTime: draft.endTime,
              reason: draft.reason.trim() || null,
            })),
          );
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    notify({
      title:
        editor === "bulk"
          ? copy.bulkSuccess
          : editing
            ? copy.updateSuccess
            : copy.createSuccess,
    });
    setEditor(null);
    setEditing(null);
    refresh();
  };

  const remove = () => {
    if (!deleting || deletePending) return;
    setDeletePending(true);
    const result = services.blockedTimes.delete(deleting.id, data.barber.id);
    setDeletePending(false);
    if (!result.ok) {
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    notify({ title: copy.deleteSuccess });
    setDeleting(null);
    refresh();
  };

  const columns: DataTableColumn<BlockedTime>[] = [
    {
      key: "date",
      header: copy.date,
      cell: (block) => formatJalaliDate(block.date),
    },
    {
      key: "time",
      header: messages.components.time.range,
      cell: (block) => (
        <span dir="ltr" className="tabular-nums">
          {toPersianDigits(block.startTime)} تا {toPersianDigits(block.endTime)}
        </span>
      ),
    },
    {
      key: "reason",
      header: copy.reason,
      cell: (block) => block.reason ?? "—",
    },
    {
      key: "actions",
      header: messages.barber.appointments.actions,
      cell: (block) => (
        <div className="flex flex-wrap gap-1">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            withArrow={false}
            onClick={() => {
              setEditing(block);
              setEditor("single");
              setDate(block.date);
              setStartTime(block.startTime);
              setEndTime(block.endTime);
              setReason(block.reason ?? "");
              setError(null);
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
            {copy.edit}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            withArrow={false}
            onClick={() => setDeleting(block)}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {copy.delete}
          </Button>
        </div>
      ),
    },
  ];

  const renderBlock = (block: BlockedTime) => (
    <div
      key={block.id}
      className="space-y-3 rounded-2xl border border-indigo-100 p-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-text-strong">
            {formatJalaliDate(block.date, false)}
          </p>
          <p
            dir="ltr"
            className="mt-1 text-start text-xs tabular-nums text-text-muted"
          >
            {toPersianDigits(block.startTime)} تا{" "}
            {toPersianDigits(block.endTime)}
          </p>
        </div>
        <CalendarOff aria-hidden="true" className="size-4 text-cancelled" />
      </div>
      <p className="text-xs leading-5 text-text-muted">{block.reason ?? "—"}</p>
      <div className="flex flex-wrap gap-1">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          withArrow={false}
          onClick={() => {
            setEditing(block);
            setEditor("single");
            setDate(block.date);
            setStartTime(block.startTime);
            setEndTime(block.endTime);
            setReason(block.reason ?? "");
          }}
        >
          {copy.edit}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          withArrow={false}
          onClick={() => setDeleting(block)}
        >
          {copy.delete}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              withArrow={false}
              onClick={openBulk}
            >
              <Plus aria-hidden="true" className="size-4" />
              {copy.createBulk}
            </Button>
            <Button type="button" onClick={openSingle}>
              <Plus aria-hidden="true" className="size-4" />
              {copy.add}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(["list", "weekly", "day"] as const).map((mode) => (
          <Button
            key={mode}
            type="button"
            variant={view === mode ? "primary" : "outline"}
            withArrow={false}
            onClick={() => setView(mode)}
          >
            {mode === "list"
              ? copy.list
              : mode === "weekly"
                ? copy.weekly
                : copy.daily}
          </Button>
        ))}
      </div>

      {view === "list" ? (
        <ResponsiveDataTable
          data={sortedBlocks}
          columns={columns}
          getRowId={(block) => block.id}
          caption={copy.title}
          emptyState={
            <EmptyState
              title={copy.empty}
              description={copy.description}
              icon={<CalendarOff aria-hidden="true" className="size-6" />}
            />
          }
          renderMobileCard={renderBlock}
        />
      ) : (
        <Card className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <PersianDatePicker
              label={copy.date}
              value={selectedDate}
              todayDate={today}
              onValueChange={(value) => value && setSelectedDate(value)}
            />
            {view === "weekly" ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  withArrow={false}
                  aria-label={messages.barber.calendar.previousWeek}
                  onClick={() => setSelectedDate(addDays(selectedDate, -7))}
                >
                  <ChevronRight className="size-5" />
                </Button>
                <span className="text-xs font-semibold text-text-muted">
                  {formatJalaliDate(weekStart, false)} —{" "}
                  {formatJalaliDate(addDays(weekStart, 6), false)}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  withArrow={false}
                  aria-label={messages.barber.calendar.nextWeek}
                  onClick={() => setSelectedDate(addDays(selectedDate, 7))}
                >
                  <ChevronLeft className="size-5" />
                </Button>
              </div>
            ) : null}
          </div>
          {view === "weekly" ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {weekDates.map((day) => {
                const blocks = sortedBlocks.filter(
                  (block) => block.date === day,
                );
                return (
                  <section
                    key={day}
                    className="space-y-2 rounded-2xl bg-indigo-50 p-3"
                  >
                    <h2 className="text-sm font-bold">
                      {weekDayLabel(weekDayIndex(day))}
                    </h2>
                    {blocks.length ? (
                      blocks.map(renderBlock)
                    ) : (
                      <p className="text-xs text-text-muted">{copy.emptyDay}</p>
                    )}
                  </section>
                );
              })}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {sortedBlocks.filter((block) => block.date === selectedDate)
                .length ? (
                sortedBlocks
                  .filter((block) => block.date === selectedDate)
                  .map(renderBlock)
              ) : (
                <EmptyState
                  title={copy.emptyDay}
                  description={copy.description}
                />
              )}
            </div>
          )}
        </Card>
      )}

      <Dialog
        open={editor !== null}
        onOpenChange={(open) => !open && setEditor(null)}
      >
        <DialogContent
          title={
            editor === "bulk" ? copy.createBulk : editing ? copy.edit : copy.add
          }
          description={copy.description}
          size="lg"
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
                form="barber-block-form"
                loading={pending}
                withArrow={false}
              >
                {editor === "bulk" ? copy.create : copy.create}
              </Button>
            </>
          }
        >
          <form id="barber-block-form" onSubmit={submit} className="space-y-5">
            {editor === "bulk" ? (
              <div className="space-y-4">
                <p className="text-xs leading-5 text-text-muted">
                  {copy.bulkHint}
                </p>
                {drafts.map((draft, index) => (
                  <div
                    key={draft.key}
                    className="space-y-3 rounded-2xl border border-indigo-100 p-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-sm font-bold">
                        {toPersianDigits(index + 1)}
                      </h3>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        withArrow={false}
                        disabled={drafts.length === 1}
                        onClick={() =>
                          setDrafts((current) =>
                            current.filter((item) => item.key !== draft.key),
                          )
                        }
                      >
                        {copy.removeInterval}
                      </Button>
                    </div>
                    <PersianDatePicker
                      label={copy.date}
                      value={draft.date}
                      todayDate={today}
                      onValueChange={(value) =>
                        value &&
                        setDrafts((current) =>
                          current.map((item) =>
                            item.key === draft.key
                              ? { ...item, date: value }
                              : item,
                          ),
                        )
                      }
                    />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Select
                        label={copy.start}
                        value={draft.startTime}
                        options={timeOptions}
                        onValueChange={(value) =>
                          setDrafts((current) =>
                            current.map((item) =>
                              item.key === draft.key
                                ? { ...item, startTime: value }
                                : item,
                            ),
                          )
                        }
                      />
                      <Select
                        label={copy.end}
                        value={draft.endTime}
                        options={timeOptions}
                        onValueChange={(value) =>
                          setDrafts((current) =>
                            current.map((item) =>
                              item.key === draft.key
                                ? { ...item, endTime: value }
                                : item,
                            ),
                          )
                        }
                      />
                    </div>
                    <Input
                      label={copy.reason}
                      placeholder={copy.reasonPlaceholder}
                      value={draft.reason}
                      onChange={(event) =>
                        setDrafts((current) =>
                          current.map((item) =>
                            item.key === draft.key
                              ? { ...item, reason: event.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  withArrow={false}
                  onClick={() =>
                    setDrafts((current) => [
                      ...current,
                      {
                        key: `draft-${globalThis.crypto.randomUUID()}`,
                        date: selectedDate,
                        startTime: "09:00",
                        endTime: "10:00",
                        reason: "",
                      },
                    ])
                  }
                >
                  <Plus className="size-4" />
                  {copy.addInterval}
                </Button>
              </div>
            ) : (
              <>
                <PersianDatePicker
                  label={copy.date}
                  value={date}
                  todayDate={today}
                  onValueChange={(value) => value && setDate(value)}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label={copy.start}
                    value={startTime}
                    options={timeOptions}
                    onValueChange={setStartTime}
                  />
                  <Select
                    label={copy.end}
                    value={endTime}
                    options={timeOptions}
                    onValueChange={setEndTime}
                  />
                </div>
                <Input
                  label={copy.reason}
                  description={copy.privateHint}
                  placeholder={copy.reasonPlaceholder}
                  value={reason}
                  maxLength={255}
                  onChange={(event) => setReason(event.target.value)}
                />
              </>
            )}
            {error ? (
              <p
                role="alert"
                className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
              >
                {error === "BLOCKED_TIME_CONFLICT"
                  ? copy.overlap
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
