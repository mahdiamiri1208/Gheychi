"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CalendarPlus } from "lucide-react";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PersianDatePicker } from "@/components/ui/calendar/PersianDatePicker";
import { TimeSlotPicker } from "@/components/ui/calendar/TimeSlotPicker";
import { Select } from "@/components/ui/Select";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { DomainErrorCode } from "@/domain/result";
import { createAppointmentId } from "@/features/booking/booking-utils";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, formatPrice, toPersianDigits } from "@/utils/persian";
import { normalizePhone } from "@/utils/phone";
import { addMinutesToTime, isoInTehran } from "@/utils/time";
import { BarberPageHeader } from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

export function BarberManualBookingView({
  initialDate,
  initialTime,
}: {
  initialDate?: string;
  initialTime?: string;
}) {
  const router = useRouter();
  const { data, now, refresh } = useBarberWorkspace();
  const today = isoInTehran(now).slice(0, 10);
  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [date, setDate] = useState<string | null>(initialDate ?? today);
  const [time, setTime] = useState<string | null>(initialTime ?? null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);
  const copy = messages.barber.manual;
  const service =
    data.services.find((candidate) => candidate.id === serviceId) ?? null;

  const availability = (() => {
    if (!service || !date) return null;
    const result = services.availability.getDay({
      barberId: data.barber.id,
      date,
      durationMinutes: service.durationMinutes,
    });
    return result.ok ? result.value : null;
  })();

  const isTimeAvailable = (
    nextServiceId: string,
    nextDate: string | null,
    candidateTime: string | null,
  ) => {
    const nextService = data.services.find(
      (candidate) => candidate.id === nextServiceId,
    );
    if (!nextService || !nextDate || !candidateTime) return false;
    const result = services.availability.getDay({
      barberId: data.barber.id,
      date: nextDate,
      durationMinutes: nextService.durationMinutes,
    });
    return (
      result.ok &&
      result.value.slots.some((slot) => slot.startTime === candidateTime)
    );
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    if (!guestName.trim() || !service || !date || !time) {
      setError("INVALID_INPUT");
      return;
    }
    const normalizedPhone = guestPhone.trim()
      ? normalizePhone(guestPhone)
      : null;
    if (guestPhone.trim() && !normalizedPhone) {
      setError("INVALID_PHONE");
      return;
    }

    setPending(true);
    setError(null);
    const result = services.appointments.bookGuest({
      id: createAppointmentId(),
      barberId: data.barber.id,
      barberUserId: data.barber.userId,
      serviceId: service.id,
      guestName: guestName.trim(),
      guestPhone: normalizedPhone,
      date,
      time,
    });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    notify({ title: copy.success });
    refresh();
    router.push(routes.barber.appointment(result.value.id));
  };

  if (!data.services.length) {
    return (
      <div className="space-y-6">
        <BarberPageHeader title={copy.title} description={copy.description} />
        <EmptyState
          title={messages.empty.noServices}
          description={copy.noServices}
          action={
            <Button asChild variant="outline" withArrow={false}>
              <Link href={routes.barber.services}>
                {messages.barber.services.title}
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <BarberPageHeader title={copy.title} description={copy.description} />
      <form
        onSubmit={submit}
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(18rem,1fr)]"
      >
        <Card className="space-y-5">
          <Input
            label={copy.guestName}
            placeholder={copy.guestNamePlaceholder}
            value={guestName}
            required
            disabled={pending}
            onChange={(event) => setGuestName(event.target.value)}
          />
          <Input
            label={`${copy.guestPhone} (${copy.guestPhoneOptional})`}
            description={copy.phoneHelp}
            value={guestPhone}
            inputMode="tel"
            dir="ltr"
            autoComplete="off"
            disabled={pending}
            error={
              error === "INVALID_PHONE"
                ? messages.errors.INVALID_PHONE
                : undefined
            }
            onChange={(event) => setGuestPhone(event.target.value)}
          />
          <Select
            label={copy.service}
            value={serviceId}
            required
            disabled={pending}
            options={data.services.map((candidate) => ({
              value: candidate.id,
              label: `${candidate.name} · ${formatDuration(candidate.durationMinutes)} · ${formatPrice(candidate.price)}`,
            }))}
            onValueChange={(value) => {
              setServiceId(value);
              if (!isTimeAvailable(value, date, time)) setTime(null);
              setError(null);
            }}
          />
          <PersianDatePicker
            label={copy.date}
            value={date}
            minDate={today}
            todayDate={today}
            disabled={pending}
            onValueChange={(value) => {
              setDate(value);
              if (!isTimeAvailable(serviceId, value, time)) setTime(null);
              setError(null);
            }}
          />
          <TimeSlotPicker
            label={copy.time}
            value={time}
            slots={(availability?.slots ?? []).map((slot) => ({
              value: slot.startTime,
              label: slot.startTime,
            }))}
            emptyMessage={
              !service
                ? copy.chooseService
                : !date
                  ? copy.chooseDate
                  : availability?.closed
                    ? copy.closed
                    : copy.noSlots
            }
            onValueChange={(value) => {
              setTime(value);
              setError(null);
            }}
          />
          {error ? (
            <p
              role="alert"
              className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
            >
              {messages.errors[error]}
            </p>
          ) : null}
          <Button
            type="submit"
            loading={pending}
            withArrow={false}
            disabled={!guestName.trim() || !service || !date || !time}
          >
            <CalendarPlus aria-hidden="true" className="size-4" />
            {pending ? copy.creating : copy.create}
          </Button>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{copy.preview}</CardTitle>
          </CardHeader>
          <CardContent>
            {service && date && time ? (
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-text-muted">{copy.guestName}</dt>
                  <dd className="mt-1 font-semibold text-text-strong">
                    {guestName.trim() || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">{copy.service}</dt>
                  <dd className="mt-1 font-semibold text-text-strong">
                    {service.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">
                    {messages.components.cards.duration}
                  </dt>
                  <dd className="mt-1 font-semibold text-text-strong">
                    {formatDuration(service.durationMinutes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">
                    {messages.components.cards.price}
                  </dt>
                  <dd className="mt-1 font-semibold text-text-strong">
                    {formatPrice(service.price)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">{copy.date}</dt>
                  <dd className="mt-1 font-semibold text-text-strong">
                    {formatJalaliDate(date)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">{copy.time}</dt>
                  <dd
                    dir="ltr"
                    className="mt-1 text-start font-semibold tabular-nums text-text-strong"
                  >
                    {toPersianDigits(time)} تا{" "}
                    {toPersianDigits(
                      addMinutesToTime(time, service.durationMinutes),
                    )}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm leading-6 text-text-muted">
                {copy.chooseService} {copy.chooseDate} {copy.chooseTime}
              </p>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
