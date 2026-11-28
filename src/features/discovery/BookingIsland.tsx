"use client";

import { ArrowLeft, Clock3 } from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DateChipStrip,
  type DateChipOption,
} from "@/components/ui/calendar/DateChipStrip";
import { TimeSlotPicker } from "@/components/ui/calendar/TimeSlotPicker";
import { Button } from "@/components/ui/Button";
import { ServiceCard } from "@/components/shared/cards/BarberAndServiceCards";
import { useAvailability } from "@/hooks/useAvailability";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useHydrated } from "@/hooks/useHydrated";
import { useSessionStore } from "@/store/session";
import { Role, type AvailabilityDay, type Service } from "@/domain/types";
import { appConfig } from "@/config/app";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { services as appServices } from "@/services/client";
import { addDays, formatJalaliDate } from "@/utils/jalali";
import { isoInTehran, addMinutesToTime } from "@/utils/time";
import { formatPrice } from "@/utils/persian";
import { saveBookingIntent } from "@/utils/auth-intent";

interface BookingIslandProps {
  barberId: string;
  services: readonly Service[];
  initialToday: string;
}

function AvailabilityNotice({ day }: { day: AvailabilityDay }) {
  if (day.closed) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-6 text-text-body"
      >
        <p className="font-bold text-text-strong">
          {messages.public.closedTitle}
        </p>
        <p className="mt-1 text-text-muted">
          {messages.public.closedDescription}
        </p>
      </div>
    );
  }
  if (!day.slots.length) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm leading-6 text-text-body"
      >
        <p className="font-bold text-text-strong">
          {messages.public.fullyBookedTitle}
        </p>
        <p className="mt-1 text-text-muted">
          {messages.public.fullyBookedDescription}
        </p>
      </div>
    );
  }
  return null;
}

export function BookingIsland({
  barberId,
  services,
  initialToday,
}: BookingIslandProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const nowIso = useClockStore((state) => state.nowIso);
  useDemoDatabaseStore((state) => state.database);
  const session = useSessionStore((state) => state.session);
  const [serviceId, setServiceId] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);

  const selectedService =
    services.find((service) => service.id === serviceId) ?? null;
  const { day, error } = useAvailability({
    barberId,
    date,
    durationMinutes: selectedService?.durationMinutes ?? null,
  });

  const currentToday = hydrated
    ? isoInTehran(new Date(nowIso)).slice(0, 10)
    : initialToday;
  const dates = useMemo(
    () =>
      Array.from({ length: appConfig.bookingWindowDays }, (_, index) =>
        addDays(currentToday, index),
      ),
    [currentToday],
  );
  const dateOptions: readonly DateChipOption[] = selectedService
    ? dates.map((date) => {
        const result = appServices.availability.getDay({
          barberId,
          date,
          durationMinutes: selectedService.durationMinutes,
        });
        const day = result.ok ? result.value : null;
        return {
          date,
          status: day
            ? day.closed
              ? "closed"
              : day.slots.length
                ? "available"
                : "busy"
            : undefined,
        };
      })
    : dates.map((date) => ({ date }));

  function selectService(service: Service) {
    setServiceId(service.id);
    setTime(null);
  }

  function selectDate(nextDate: string) {
    setDate(nextDate);
    setTime(null);
  }

  function continueBooking() {
    if (!selectedService || !date || !time) return;
    saveBookingIntent({ barberId, serviceId: selectedService.id, date, time });
    const destination = routes.customer.book(barberId);
    const profile =
      hydrated && session?.authenticated
        ? appServices.customerProfiles.getByUserId(session.userId)
        : null;
    const hasCustomerProfile = Boolean(
      hydrated &&
      session?.authenticated &&
      session.activeSessionRoles.includes(Role.CUSTOMER) &&
      profile?.ok &&
      profile.value,
    );
    router.push(
      hasCustomerProfile
        ? destination
        : `${routes.login}?returnTo=${encodeURIComponent(destination)}`,
    );
  }

  const ready = Boolean(
    selectedService &&
    date &&
    time &&
    day &&
    !day.closed &&
    !error &&
    day.slots.some(
      (slot) =>
        slot.startTime === time &&
        slot.endTime ===
          addMinutesToTime(time, selectedService.durationMinutes),
    ),
  );

  return (
    <div className="space-y-8 pb-28 md:pb-0">
      <section aria-labelledby="booking-services-title">
        <div className="mb-4 space-y-1">
          <h2 id="booking-services-title" className="text-xl font-bold">
            {messages.public.profileServicesTitle}
          </h2>
          <p className="text-sm leading-6 text-text-muted">
            {messages.public.profileServicesDescription}
          </p>
        </div>
        {services.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {services.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                selected={service.id === serviceId}
                onSelect={() => selectService(service)}
              />
            ))}
          </div>
        ) : (
          <p className="rounded-2xl bg-surface p-5 text-sm text-text-muted">
            {messages.empty.noServices}
          </p>
        )}
      </section>

      {!selectedService ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-surface-soft p-5 text-center text-sm text-text-muted">
          {messages.public.chooseServiceFirst}
        </div>
      ) : (
        <div className="space-y-7 rounded-3xl border border-indigo-100 bg-surface p-4 shadow-soft sm:p-6">
          <div className="flex min-h-11 items-center gap-1 text-xs font-semibold text-indigo-700">
            <span>{messages.common.selected}</span>
            <span aria-hidden="true">·</span>
            <span>{selectedService.name}</span>
          </div>
          <DateChipStrip
            dates={dateOptions}
            value={date}
            onValueChange={selectDate}
            todayDate={currentToday}
          />
          {date ? (
            <section aria-labelledby="booking-time-title" className="space-y-3">
              <div>
                <h3
                  id="booking-time-title"
                  className="text-sm font-semibold text-text-strong"
                >
                  {messages.public.selectTime}
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  {formatJalaliDate(date)}
                </p>
              </div>
              {error ? (
                <p
                  role="alert"
                  className="rounded-2xl bg-danger-soft p-4 text-sm text-danger"
                >
                  {messages.public.dateUnavailable}
                </p>
              ) : day ? (
                <>
                  <AvailabilityNotice day={day} />
                  {!day.closed && day.slots.length ? (
                    <TimeSlotPicker
                      slots={day.slots.map((slot) => ({
                        value: slot.startTime,
                        label: `${slot.startTime}–${slot.endTime}`,
                      }))}
                      value={time}
                      onValueChange={setTime}
                      label={messages.components.time.chooseSlot}
                      layout="strip"
                    />
                  ) : null}
                </>
              ) : (
                <p className="flex items-center gap-2 rounded-2xl bg-indigo-50 p-4 text-sm text-text-muted">
                  <Clock3 aria-hidden="true" className="size-4" />
                  {messages.common.loading}
                </p>
              )}
            </section>
          ) : (
            <p className="rounded-2xl bg-indigo-50 p-4 text-center text-sm text-text-muted">
              {messages.customer.booking.chooseDate}
            </p>
          )}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-indigo-100 bg-surface/95 p-3 shadow-soft backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-text-muted">
              {messages.public.bookingPrice}
            </p>
            <p className="truncate text-sm font-bold text-text-strong">
              {selectedService ? formatPrice(selectedService.price) : "—"}
            </p>
          </div>
          <Button
            type="button"
            disabled={!ready}
            onClick={continueBooking}
            className="shrink-0"
          >
            {messages.public.continueBooking}
          </Button>
        </div>
      </div>

      <div className="hidden items-center justify-between gap-4 rounded-3xl bg-indigo-950 p-5 text-white md:flex">
        <div>
          <p className="text-xs text-indigo-200">
            {messages.public.bookingPrice}
          </p>
          <p className="mt-1 font-bold">
            {selectedService ? formatPrice(selectedService.price) : "—"}
          </p>
        </div>
        <Button
          type="button"
          disabled={!ready}
          onClick={continueBooking}
          variant="secondary"
        >
          {messages.public.continueBooking}
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
