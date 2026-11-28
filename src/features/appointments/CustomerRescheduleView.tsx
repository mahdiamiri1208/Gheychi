"use client";

import { AlertTriangle, ArrowRight, CalendarDays, Clock3 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import {
  Button,
  Card,
  PersianDatePicker,
  TimeSlotPicker,
  notify,
} from "@/components/ui";
import { appConfig } from "@/config/app";
import { routes } from "@/config/routes";
import { getRescheduleEligibility } from "@/domain/policies";
import type { DomainErrorCode } from "@/domain/result";
import type { Appointment } from "@/domain/types";
import { useAvailability } from "@/hooks/useAvailability";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { AppointmentRecord } from "@/services/appointment-state";
import { useClockStore } from "@/store/clock";
import { cn } from "@/utils/cn";
import { addDays, formatJalaliDate } from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";
import { isoInTehran } from "@/utils/time";
import { useCustomerAppointment } from "./useCustomerAppointment";

export interface CustomerRescheduleViewProps {
  appointmentId: string;
}

function RescheduleHeader({ appointmentId }: { appointmentId: string }) {
  return (
    <header className="space-y-3">
      <Link
        href={routes.customer.appointment(appointmentId)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
        {messages.common.back}
      </Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {messages.customer.reschedule.title}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.customer.reschedule.description}
        </p>
      </div>
    </header>
  );
}

function SummaryItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-2xl bg-surface-soft p-4">
      <dt className="text-xs font-medium leading-5 text-text-muted">{label}</dt>
      <dd className="mt-1 text-sm font-semibold leading-6 text-text-strong">
        {children}
      </dd>
    </div>
  );
}

function CurrentAppointmentSummary({ appointment }: { appointment: Appointment }) {
  return (
    <Card className="space-y-5" aria-labelledby="current-appointment-title">
      <h2
        id="current-appointment-title"
        className="text-lg font-bold leading-7 text-text-strong"
      >
        {messages.customer.reschedule.currentAppointment}
      </h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        <SummaryItem label={messages.components.appointment.reference}>
          <span dir="ltr" className="tabular-nums">
            {toPersianDigits(appointment.id)}
          </span>
        </SummaryItem>
        <SummaryItem label={messages.customer.barber}>
          {appointment.barberName}
        </SummaryItem>
        <SummaryItem label={messages.components.appointment.service}>
          {appointment.serviceName}
        </SummaryItem>
        <SummaryItem label={messages.components.cards.duration}>
          {formatDuration(appointment.durationMinutes)}
        </SummaryItem>
        <SummaryItem label={messages.components.appointment.dateAndTime}>
          {formatJalaliDate(appointment.date)}
        </SummaryItem>
        <SummaryItem label={messages.customer.scheduledTime}>
          <span dir="ltr" className="tabular-nums">
            {toPersianDigits(appointment.time)} {messages.components.time.to}{" "}
            {toPersianDigits(appointment.endTime)}
          </span>
        </SummaryItem>
      </dl>
    </Card>
  );
}

function TimeColumn({
  label,
  date,
  startTime,
  endTime,
  highlighted = false,
}: {
  label: string;
  date: string;
  startTime: string;
  endTime: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        highlighted
          ? "border-indigo-200 bg-indigo-50"
          : "border-indigo-100 bg-surface-soft",
      )}
    >
      <h3 className="text-sm font-bold text-text-strong">{label}</h3>
      <p className="mt-2 text-sm leading-6 text-text-body">
        {formatJalaliDate(date)}
      </p>
      <p dir="ltr" className="mt-1 text-sm font-semibold text-text-strong">
        <span className="tabular-nums">
          {toPersianDigits(startTime)} {messages.components.time.to}{" "}
          {toPersianDigits(endTime)}
        </span>
      </p>
    </div>
  );
}

function TimeComparison({
  appointment,
  date,
  startTime,
  endTime,
}: {
  appointment: Appointment;
  date: string;
  startTime: string;
  endTime: string;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <TimeColumn
        label={messages.customer.reschedule.oldTime}
        date={appointment.date}
        startTime={appointment.time}
        endTime={appointment.endTime}
      />
      <TimeColumn
        label={messages.customer.reschedule.newTime}
        date={date}
        startTime={startTime}
        endTime={endTime}
        highlighted
      />
    </div>
  );
}

function AvailabilityNotice({
  date,
  error,
  closed,
  hasSlots,
}: {
  date: string | null;
  error: DomainErrorCode | null;
  closed: boolean;
  hasSlots: boolean;
}) {
  if (!date) {
    return (
      <p
        role="status"
        className="rounded-2xl bg-indigo-50 px-4 py-5 text-center text-sm text-text-muted"
      >
        {messages.customer.booking.chooseDate}
      </p>
    );
  }
  if (error) {
    return (
      <p
        role="alert"
        className="rounded-2xl bg-danger-soft p-4 text-sm leading-6 text-danger"
      >
        {messages.errors[error]}
      </p>
    );
  }
  if (closed) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4"
      >
        <p className="font-bold text-text-strong">
          {messages.customer.booking.dayClosed}
        </p>
        <p className="mt-1 text-sm leading-6 text-text-muted">
          {messages.public.closedDescription}
        </p>
      </div>
    );
  }
  if (!hasSlots) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4"
      >
        <p className="font-bold text-text-strong">
          {messages.customer.reschedule.noSlots}
        </p>
        <p className="mt-1 text-sm leading-6 text-text-muted">
          {messages.empty.noSlotsDescription}
        </p>
      </div>
    );
  }
  return null;
}

function ReadyReschedule({
  record,
  customerId,
}: {
  record: AppointmentRecord;
  customerId: string;
}) {
  const router = useRouter();
  const nowIso = useClockStore((state) => state.nowIso);
  const { appointment, internalState } = record;
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [submitError, setSubmitError] = useState<DomainErrorCode | null>(null);
  const submitLock = useRef(false);

  const eligibility = getRescheduleEligibility({
    appointment,
    internalState,
    now: new Date(nowIso),
  });
  const today = isoInTehran(new Date(nowIso)).slice(0, 10);
  const maxDate = addDays(today, appConfig.bookingWindowDays);
  const { day, error: availabilityError } = useAvailability({
    barberId: appointment.barberId,
    date: eligibility.eligible ? date : null,
    durationMinutes: appointment.durationMinutes,
    excludeAppointmentId: appointment.id,
  });
  const selectedSlot =
    day?.slots.find((slot) => slot.startTime === time) ?? null;
  const canConfirm = Boolean(
    eligibility.eligible &&
      date &&
      selectedSlot &&
      !availabilityError &&
      !day?.closed,
  );

  if (!eligibility.eligible) {
    return (
      <div className="space-y-5">
        <CurrentAppointmentSummary appointment={appointment} />
        <Card
          role="alert"
          className="flex items-start gap-3 border-warning/30 bg-warning-soft text-warning"
        >
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <div>
            <h2 className="font-bold">
              {messages.errors[
                eligibility.reason ?? "RESCHEDULE_NOT_ALLOWED"
              ]}
            </h2>
            <p className="mt-1 text-sm leading-6">
              {messages.customer.reschedule.description}
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const selectDate = (nextDate: string | null) => {
    setDate(nextDate);
    setTime(null);
    setSubmitError(null);
  };

  const openConfirmation = () => {
    if (!canConfirm || pending) return;
    setSubmitError(null);
    setConfirmOpen(true);
  };

  const confirmReschedule = () => {
    if (
      submitLock.current ||
      pending ||
      !canConfirm ||
      !date ||
      !selectedSlot
    ) {
      return;
    }

    submitLock.current = true;
    setPending(true);
    setSubmitError(null);

    try {
      const result = services.appointmentReschedule.reschedule({
        appointmentId: appointment.id,
        customerId,
        date,
        time: selectedSlot.startTime,
      });
      if (!result.ok) {
        setSubmitError(result.error);
        notify({ title: messages.errors[result.error], tone: "error" });
        return;
      }

      setConfirmOpen(false);
      notify({ title: messages.customer.reschedule.success });
      router.push(routes.customer.appointment(appointment.id));
    } catch {
      setSubmitError("INVALID_INPUT");
      notify({ title: messages.errors.INVALID_INPUT, tone: "error" });
    } finally {
      submitLock.current = false;
      setPending(false);
    }
  };

  return (
    <div className="space-y-5">
      <CurrentAppointmentSummary appointment={appointment} />

      <Card className="space-y-5">
        <p
          role="status"
          className="rounded-2xl bg-indigo-50 p-4 text-sm leading-6 text-indigo-900"
        >
          {eligibility.usesDelayRemedy
            ? messages.customer.reschedule.remedyNote
            : messages.customer.reschedule.allowanceNote}
        </p>

        <PersianDatePicker
          value={date}
          onValueChange={selectDate}
          label={messages.customer.reschedule.chooseDate}
          minDate={today}
          maxDate={maxDate}
          todayDate={today}
          disabled={pending}
        />

        <div className="border-t border-indigo-100 pt-5">
          {date && day && !availabilityError && !day.closed ? (
            <TimeSlotPicker
              slots={day.slots.map((slot) => ({
                value: slot.startTime,
                label: `${slot.startTime}–${slot.endTime}`,
              }))}
              value={selectedSlot ? time : null}
              onValueChange={(nextTime) => {
                if (pending) return;
                setTime(nextTime);
                setSubmitError(null);
              }}
              label={messages.customer.reschedule.chooseTime}
              emptyMessage={messages.customer.reschedule.noSlots}
              layout="strip"
            />
          ) : (
            <AvailabilityNotice
              date={date}
              error={availabilityError}
              closed={day?.closed ?? false}
              hasSlots={Boolean(day?.slots.length)}
            />
          )}
        </div>
      </Card>

      {date && selectedSlot ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-bold leading-7 text-text-strong">
            {messages.customer.reschedule.comparisonTitle}
          </h2>
          <TimeComparison
            appointment={appointment}
            date={date}
            startTime={selectedSlot.startTime}
            endTime={selectedSlot.endTime}
          />
        </Card>
      ) : null}

      <Card className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm leading-6 text-text-muted">
          {messages.customer.reschedule.selectionRequired}
        </p>
        <Button
          type="button"
          disabled={!canConfirm || pending}
          loading={pending}
          onClick={openConfirmation}
          withArrow={false}
        >
          {messages.customer.reschedule.confirm}
        </Button>
      </Card>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={(nextOpen) => {
          if (pending) return;
          setConfirmOpen(nextOpen);
          if (!nextOpen) setSubmitError(null);
        }}
        title={messages.customer.reschedule.confirmTitle}
        description={messages.customer.reschedule.confirmDescription}
        confirmLabel={messages.customer.reschedule.confirm}
        pending={pending}
        onConfirm={confirmReschedule}
      >
        {date && selectedSlot ? (
          <TimeComparison
            appointment={appointment}
            date={date}
            startTime={selectedSlot.startTime}
            endTime={selectedSlot.endTime}
          />
        ) : null}
        {submitError ? (
          <p role="alert" className="mt-4 text-sm font-medium text-danger">
            {messages.errors[submitError]}
          </p>
        ) : null}
      </ConfirmationDialog>
    </div>
  );
}

export function CustomerRescheduleView({
  appointmentId,
}: CustomerRescheduleViewProps) {
  const state = useCustomerAppointment(appointmentId);

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <RescheduleHeader appointmentId={appointmentId} />
      {state.status === "loading" ? <LoadingSkeleton rows={2} /> : null}
      {state.status === "error" ? (
        <ErrorState
          title={messages.customer.loadAppointmentError}
          description={messages.errors[state.error]}
          onRetry={state.retry}
        />
      ) : null}
      {state.status === "notFound" ? (
        <EmptyState
          title={messages.common.notFound}
          description={messages.common.notFoundDescription}
          icon={<CalendarDays aria-hidden="true" className="size-6" />}
          action={
            <Button asChild variant="outline" withArrow={false}>
              <Link href={routes.customer.appointments}>
                {messages.nav.customerAppointments}
              </Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "denied" ? (
        <EmptyState
          title={messages.common.accessDenied}
          description={messages.customer.ownershipDenied}
          icon={<Clock3 aria-hidden="true" className="size-6" />}
          action={
            <Button asChild variant="outline" withArrow={false}>
              <Link href={routes.customer.appointments}>
                {messages.nav.customerAppointments}
              </Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "ready" ? (
        <ReadyReschedule
          key={state.data.record.appointment.id}
          record={state.data.record}
          customerId={state.data.customerId}
        />
      ) : null}
    </div>
  );
}
