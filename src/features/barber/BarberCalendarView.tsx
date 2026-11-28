"use client";

import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import {
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { AppointmentStatusBadge } from "@/components/shared/badges/StatusBadges";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Sheet, SheetContent } from "@/components/ui/Dialog";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { BarberAppointmentEntry } from "@/services/barber-workspace.service";
import type {
  AvailabilityDay,
  BlockedTime,
  WeeklySchedule,
} from "@/domain/types";
import {
  addDays,
  formatJalaliDate,
  startOfSaturdayWeek,
  weekDayIndex,
  weekDayLabel,
} from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";
import { isoInTehran, timeToMinutes } from "@/utils/time";
import {
  BarberAppointmentFacts,
  BarberAppointmentIdentity,
  BarberOriginBadge,
  BarberPageHeader,
} from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

type CalendarSelection =
  | { type: "available"; date: string; time: string }
  | { type: "appointment"; entry: BarberAppointmentEntry }
  | { type: "blocked"; block: BlockedTime }
  | null;

export function BarberCalendarView() {
  const { data, now, refresh } = useBarberWorkspace();
  const today = isoInTehran(now).slice(0, 10);
  const [mode, setMode] = useState<"daily" | "weekly">("daily");
  const [selectedDate, setSelectedDate] = useState(today);
  const [selection, setSelection] = useState<CalendarSelection>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const copy = messages.barber.calendar;
  const weekStart = startOfSaturdayWeek(selectedDate);
  const dates = useMemo(
    () =>
      mode === "daily"
        ? [selectedDate]
        : Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)),
    [mode, selectedDate, weekStart],
  );

  const availability: Record<string, AvailabilityDay | null> = {};
  for (const date of dates) {
    const day = services.availability.getDay({
      barberId: data.barber.id,
      date,
      durationMinutes: policy.SLOT_MINUTES,
    });
    availability[date] = day.ok ? day.value : null;
  }

  const move = (direction: number) => {
    setSelectedDate((current) =>
      addDays(current, direction * (mode === "daily" ? 1 : 7)),
    );
    setSelection(null);
  };

  const deleteBlock = async () => {
    if (selection?.type !== "blocked") return;
    setDeleting(true);
    const result = services.blockedTimes.delete(
      selection.block.id,
      data.barber.id,
    );
    setDeleting(false);
    if (!result.ok) {
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    notify({
      title: copy.deleteBlock,
      description: messages.barber.blockedTimes.deleteSuccess,
    });
    setDeleteOpen(false);
    setSelection(null);
    refresh();
  };

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={mode === "daily" ? "primary" : "outline"}
              withArrow={false}
              onClick={() => setMode("daily")}
            >
              {copy.daily}
            </Button>
            <Button
              type="button"
              variant={mode === "weekly" ? "primary" : "outline"}
              withArrow={false}
              onClick={() => setMode("weekly")}
            >
              {copy.weekly}
            </Button>
          </div>
        }
      />

      <Card className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="icon"
              variant="outline"
              withArrow={false}
              aria-label={
                mode === "daily" ? copy.previousDay : copy.previousWeek
              }
              onClick={() => move(-1)}
            >
              <ChevronRight aria-hidden="true" className="size-5" />
            </Button>
            <Button
              type="button"
              variant="soft"
              withArrow={false}
              onClick={() => setSelectedDate(today)}
            >
              {messages.common.today}
            </Button>
            <Button
              type="button"
              size="icon"
              variant="outline"
              withArrow={false}
              aria-label={mode === "daily" ? copy.nextDay : copy.nextWeek}
              onClick={() => move(1)}
            >
              <ChevronLeft aria-hidden="true" className="size-5" />
            </Button>
          </div>
          <p className="text-sm font-bold text-text-strong">
            {formatJalaliDate(mode === "daily" ? selectedDate : weekStart)}
            {mode === "weekly"
              ? ` — ${formatJalaliDate(addDays(weekStart, 6), false)}`
              : ""}
          </p>
        </div>

        {mode === "daily" ? (
          <DayCalendar
            date={selectedDate}
            schedule={
              data.schedules.find(
                (entry) => entry.day === weekDayIndex(selectedDate),
              ) ?? null
            }
            appointments={data.appointments.filter(
              (entry) =>
                entry.appointment.date === selectedDate &&
                (entry.appointment.status === "BOOKED" ||
                  entry.appointment.status === "ARRIVED"),
            )}
            blocks={data.blockedTimes.filter(
              (block) => block.date === selectedDate,
            )}
            availability={availability[selectedDate] ?? null}
            onAvailable={(time) =>
              setSelection({ type: "available", date: selectedDate, time })
            }
            onAppointment={(entry) =>
              setSelection({ type: "appointment", entry })
            }
            onBlocked={(block) => setSelection({ type: "blocked", block })}
          />
        ) : (
          <div
            className="overflow-x-auto pb-2"
            data-testid="weekly-calendar-scroll"
          >
            <div className="grid min-w-[1050px] grid-cols-7 gap-3">
              {dates.map((date) => (
                <DayCalendar
                  key={date}
                  compact
                  date={date}
                  schedule={
                    data.schedules.find(
                      (entry) => entry.day === weekDayIndex(date),
                    ) ?? null
                  }
                  appointments={data.appointments.filter(
                    (entry) =>
                      entry.appointment.date === date &&
                      (entry.appointment.status === "BOOKED" ||
                        entry.appointment.status === "ARRIVED"),
                  )}
                  blocks={data.blockedTimes.filter(
                    (block) => block.date === date,
                  )}
                  availability={availability[date] ?? null}
                  onAvailable={(time) =>
                    setSelection({ type: "available", date, time })
                  }
                  onAppointment={(entry) =>
                    setSelection({ type: "appointment", entry })
                  }
                  onBlocked={(block) =>
                    setSelection({ type: "blocked", block })
                  }
                />
              ))}
            </div>
          </div>
        )}
      </Card>

      <Sheet
        open={selection !== null}
        onOpenChange={(open) => !open && setSelection(null)}
      >
        <SheetContent
          title={
            selection?.type === "appointment"
              ? copy.appointmentDetails
              : selection?.type === "blocked"
                ? copy.blockedDetails
                : copy.available
          }
          description={
            selection && "date" in selection
              ? formatJalaliDate(selection.date)
              : undefined
          }
          footer={
            selection?.type === "available" ? (
              <>
                <Button asChild variant="outline" withArrow={false}>
                  <Link
                    href={`${routes.barber.blockedTimes}?create=1&date=${selection.date}&time=${selection.time}`}
                  >
                    {copy.blockTime}
                  </Link>
                </Button>
                <Button asChild>
                  <Link
                    href={`${routes.barber.newAppointment}?date=${selection.date}&time=${selection.time}`}
                  >
                    {copy.manualBooking}
                  </Link>
                </Button>
              </>
            ) : selection?.type === "appointment" ? (
              <Button asChild>
                <Link
                  href={routes.barber.appointment(
                    selection.entry.appointment.id,
                  )}
                >
                  {messages.barber.appointments.details}
                </Link>
              </Button>
            ) : selection?.type === "blocked" ? (
              <>
                <Button
                  type="button"
                  variant="danger"
                  withArrow={false}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  {copy.deleteBlock}
                </Button>
                <Button asChild variant="outline" withArrow={false}>
                  <Link
                    href={`${routes.barber.blockedTimes}?edit=${selection.block.id}`}
                  >
                    <Pencil aria-hidden="true" className="size-4" />
                    {copy.editBlock}
                  </Link>
                </Button>
              </>
            ) : null
          }
        >
          {selection?.type === "available" ? (
            <div className="space-y-4">
              <p
                dir="ltr"
                className="text-start text-2xl font-bold tabular-nums text-indigo-900"
              >
                {toPersianDigits(selection.time)}
              </p>
              <p className="text-sm leading-6 text-text-muted">
                {copy.slotHint}
              </p>
            </div>
          ) : selection?.type === "appointment" ? (
            <div className="space-y-5">
              <AppointmentStatusBadge
                status={selection.entry.appointment.status}
              />
              <BarberAppointmentIdentity entry={selection.entry} />
              <BarberAppointmentFacts entry={selection.entry} />
            </div>
          ) : selection?.type === "blocked" ? (
            <dl className="space-y-4 text-sm">
              <div>
                <dt className="font-semibold text-text-muted">
                  {copy.privateReason}
                </dt>
                <dd className="mt-1 text-text-strong">
                  {selection.block.reason ?? copy.noReason}
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-text-muted">
                  {messages.barber.blockedTimes.start}
                </dt>
                <dd dir="ltr" className="mt-1 text-start tabular-nums">
                  {toPersianDigits(selection.block.startTime)} تا{" "}
                  {toPersianDigits(selection.block.endTime)}
                </dd>
              </div>
            </dl>
          ) : null}
        </SheetContent>
      </Sheet>

      <ConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={copy.deleteBlock}
        description={messages.barber.blockedTimes.deleteDescription}
        confirmLabel={messages.common.delete}
        tone="danger"
        pending={deleting}
        onConfirm={() => void deleteBlock()}
      />
    </div>
  );
}

function DayCalendar({
  date,
  schedule,
  appointments,
  blocks,
  availability,
  compact = false,
  onAvailable,
  onAppointment,
  onBlocked,
}: {
  date: string;
  schedule: WeeklySchedule | null;
  appointments: BarberAppointmentEntry[];
  blocks: BlockedTime[];
  availability: AvailabilityDay | null;
  compact?: boolean;
  onAvailable: (time: string) => void;
  onAppointment: (entry: BarberAppointmentEntry) => void;
  onBlocked: (block: BlockedTime) => void;
}) {
  const copy = messages.barber.calendar;
  const active = Boolean(schedule?.active);
  const slotCount =
    active && schedule
      ? (timeToMinutes(schedule.endTime) - timeToMinutes(schedule.startTime)) /
        policy.SLOT_MINUTES
      : 0;
  const availableTimes = new Set(
    availability?.slots.map((slot) => slot.startTime) ?? [],
  );
  const rows = Array.from({ length: slotCount }, (_, index) => {
    const minutes =
      timeToMinutes(schedule!.startTime) + index * policy.SLOT_MINUTES;
    return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  });
  const blockStyle = (
    startTime: string,
    durationMinutes: number,
  ): CSSProperties => {
    const startIndex =
      (timeToMinutes(startTime) - timeToMinutes(schedule!.startTime)) /
      policy.SLOT_MINUTES;
    return {
      gridRow: `${startIndex + 1} / span ${durationMinutes / policy.SLOT_MINUTES}`,
    };
  };

  return (
    <section
      className={
        compact
          ? "rounded-2xl border border-indigo-100 bg-surface p-2"
          : "space-y-3"
      }
      aria-label={formatJalaliDate(date)}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className={compact ? "text-xs font-bold" : "text-base font-bold"}>
          {compact ? weekDayLabel(weekDayIndex(date)) : formatJalaliDate(date)}
        </h2>
        {!compact && schedule?.active ? (
          <span dir="ltr" className="text-xs tabular-nums text-text-muted">
            {toPersianDigits(schedule.startTime)} تا{" "}
            {toPersianDigits(schedule.endTime)}
          </span>
        ) : null}
      </div>

      {!active ? (
        <EmptyState
          title={copy.closedTitle}
          description={copy.closedDescription}
          icon={<CalendarOff aria-hidden="true" className="size-6" />}
          className={compact ? "px-2 py-6 shadow-none" : undefined}
        />
      ) : (
        <div className="space-y-3">
          {!compact && availability && availability.slots.length === 0 ? (
            <div className="rounded-2xl bg-indigo-50 px-4 py-3 text-center">
              <p className="text-sm font-bold text-text-strong">
                {copy.fullyBookedTitle}
              </p>
              <p className="mt-1 text-xs leading-5 text-text-muted">
                {copy.fullyBookedDescription}
              </p>
            </div>
          ) : null}
          <div
            className={
              compact
                ? "grid grid-cols-1"
                : "grid grid-cols-[3.5rem_minmax(0,1fr)] gap-2"
            }
          >
            {!compact ? (
              <div
                className="grid gap-1"
                style={{
                  gridTemplateRows: `repeat(${slotCount}, minmax(2.75rem, 1fr))`,
                }}
                aria-hidden="true"
              >
                {rows.map((time) => (
                  <span
                    key={time}
                    dir="ltr"
                    className="pt-1 text-center text-[0.65rem] tabular-nums text-text-muted"
                  >
                    {toPersianDigits(time)}
                  </span>
                ))}
              </div>
            ) : null}
            <div
              className="grid gap-1"
              style={{
                gridTemplateRows: `repeat(${slotCount}, minmax(2.75rem, 1fr))`,
              }}
              data-testid={compact ? undefined : "daily-calendar-grid"}
            >
              {rows.map((time) => {
                const appointment = appointments.find(
                  (entry) =>
                    entry.appointment.time === time &&
                    timeToMinutes(entry.appointment.endTime) >
                      timeToMinutes(time),
                );
                const block = blocks.find(
                  (candidate) =>
                    candidate.startTime === time &&
                    timeToMinutes(candidate.endTime) > timeToMinutes(time),
                );
                if (appointment) {
                  const duration =
                    timeToMinutes(appointment.appointment.endTime) -
                    timeToMinutes(appointment.appointment.time);
                  return (
                    <button
                      key={time}
                      type="button"
                      style={blockStyle(time, duration)}
                      onClick={() => onAppointment(appointment)}
                      className="z-10 flex min-h-11 flex-col justify-center gap-1 overflow-hidden rounded-xl border border-booked/30 bg-booked-soft px-2 text-start text-booked transition-shadow hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      data-testid="appointment-calendar-block"
                      data-duration-minutes={duration}
                    >
                      <span className="truncate text-xs font-bold">
                        {appointment.appointment.customerName ??
                          appointment.appointment.guestName}
                      </span>
                      <span dir="ltr" className="text-[0.65rem] tabular-nums">
                        {toPersianDigits(appointment.appointment.time)} —{" "}
                        {toPersianDigits(appointment.appointment.endTime)}
                      </span>
                      {!compact ? (
                        <span className="truncate text-[0.65rem]">
                          {appointment.appointment.serviceName} ·{" "}
                          {formatDuration(duration)}
                        </span>
                      ) : null}
                      {!compact ? (
                        <BarberOriginBadge entry={appointment} />
                      ) : null}
                    </button>
                  );
                }
                if (block) {
                  const duration =
                    timeToMinutes(block.endTime) -
                    timeToMinutes(block.startTime);
                  return (
                    <button
                      key={time}
                      type="button"
                      style={blockStyle(time, duration)}
                      onClick={() => onBlocked(block)}
                      className="z-10 flex min-h-11 flex-col justify-center gap-1 overflow-hidden rounded-xl border border-cancelled/30 bg-cancelled-soft px-2 text-start text-cancelled focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      data-testid="blocked-calendar-block"
                    >
                      <span className="truncate text-xs font-bold">
                        {copy.blocked}
                      </span>
                      <span dir="ltr" className="text-[0.65rem] tabular-nums">
                        {toPersianDigits(block.startTime)} —{" "}
                        {toPersianDigits(block.endTime)}
                      </span>
                    </button>
                  );
                }
                if (availableTimes.has(time)) {
                  return (
                    <button
                      key={time}
                      type="button"
                      onClick={() => onAvailable(time)}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-success/25 bg-success-soft px-2 text-start text-success transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`${copy.manualBooking} ${toPersianDigits(time)}`}
                      data-testid="available-calendar-slot"
                    >
                      <span className="text-xs font-bold">
                        {copy.available}
                      </span>
                      <span dir="ltr" className="text-[0.65rem] tabular-nums">
                        {toPersianDigits(time)}
                      </span>
                    </button>
                  );
                }
                return (
                  <div
                    key={time}
                    className="min-h-11 rounded-xl border border-dashed border-indigo-100 bg-surface-soft"
                    aria-hidden="true"
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
