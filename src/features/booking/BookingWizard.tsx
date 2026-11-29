"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Info,
  Scissors,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ServiceCard } from "@/components/shared/cards/BarberAndServiceCards";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import {
  BookingStepper,
  type BookingStep,
} from "@/components/shared/forms/BookingStepper";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { TodayHours } from "@/components/shared/TodayHours";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  DateChipStrip,
  type DateChipOption,
} from "@/components/ui/calendar/DateChipStrip";
import { TimeSlotPicker } from "@/components/ui/calendar/TimeSlotPicker";
import { routes } from "@/config/routes";
import type { DomainErrorCode } from "@/domain/result";
import type {
  Appointment,
  Barber,
  Customer,
  DemoDatabase,
  Service,
  WeeklySchedule,
} from "@/domain/types";
import {
  useAvailability,
  type AvailabilityState,
} from "@/hooks/useAvailability";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { cn } from "@/utils/cn";
import { formatJalaliDate } from "@/utils/jalali";
import { formatPrice } from "@/utils/persian";
import { isoInTehran } from "@/utils/time";
import { todayHoursLabel } from "@/utils/schedule";
import { BookingSummary } from "./BookingSummary";
import {
  buildBookingDates,
  clearIntentSafely,
  clearLastBookingId,
  createAppointmentId,
  isReloadNavigation,
  readIntentSafely,
  readLastBookingId,
  storeLastBookingId,
} from "./booking-utils";

type BookingStepIndex = 0 | 1 | 2 | 3 | 4 | 5;

interface BookingContext {
  barber: Barber;
  catalog: Service[];
  schedules: WeeklySchedule[];
  customer: Customer;
}

type BookingContextState =
  | { status: "ready"; value: BookingContext }
  | { status: "error"; error: DomainErrorCode };

interface BookingNotice {
  tone: "info" | "warning" | "error";
  text: string;
}

interface RaceAvailability {
  database: DemoDatabase;
  nowIso: string;
  date: string;
  serviceId: string;
  state: AvailabilityState;
}

const bookingSteps: readonly BookingStep[] = [
  { label: messages.customer.booking.stepBarber },
  { label: messages.customer.booking.stepService },
  { label: messages.customer.booking.stepDate },
  { label: messages.customer.booking.stepTime },
  { label: messages.customer.booking.stepReview },
  { label: messages.customer.booking.stepSuccess },
];

function BookingSkeleton() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Card>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="mt-4 h-8 w-56" />
        <Skeleton className="mt-3 h-4 w-40" />
      </Card>
      <Skeleton className="h-24 w-full rounded-3xl" />
      <LoadingSkeleton rows={2} />
    </div>
  );
}

function SelectedDayState({
  availability,
  onRetry,
}: {
  availability: AvailabilityState;
  onRetry: () => void;
}) {
  if (availability.error) {
    return (
      <ErrorState
        description={messages.errors[availability.error]}
        onRetry={onRetry}
      />
    );
  }
  if (!availability.day) return null;
  if (availability.day.closed) {
    return (
      <EmptyState
        title={messages.customer.booking.dayClosed}
        description={messages.public.closedDescription}
        icon={<CalendarDays aria-hidden="true" className="size-6" />}
      />
    );
  }
  if (availability.day.slots.length === 0) {
    return (
      <EmptyState
        title={messages.customer.booking.dayFull}
        description={messages.empty.noSlotsDescription}
        icon={<Clock3 aria-hidden="true" className="size-6" />}
      />
    );
  }
  return null;
}

function Notice({ notice }: { notice: BookingNotice }) {
  const Icon = notice.tone === "info" ? Info : AlertTriangle;
  return (
    <div
      role={notice.tone === "error" ? "alert" : "status"}
      aria-live="polite"
      className={cn(
        "flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm leading-6",
        notice.tone === "info" &&
          "border-indigo-200 bg-indigo-50 text-indigo-900",
        notice.tone === "warning" &&
          "border-warning/30 bg-warning-soft text-warning",
        notice.tone === "error" &&
          "border-danger/30 bg-danger-soft text-danger",
      )}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <p>{notice.text}</p>
    </div>
  );
}

export interface BookingWizardProps {
  barberId: string;
}

export function BookingWizard({ barberId }: BookingWizardProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [reloadToken, setReloadToken] = useState(0);
  const [currentStep, setCurrentStep] = useState<BookingStepIndex>(0);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [notice, setNotice] = useState<BookingNotice | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successAppointment, setSuccessAppointment] =
    useState<Appointment | null>(null);
  const [raceAvailability, setRaceAvailability] =
    useState<RaceAvailability | null>(null);
  const resumeChecked = useRef(false);
  const submitLock = useRef(false);

  const context = useMemo<BookingContextState | null>(() => {
    void database;
    void reloadToken;
    if (!hydrated || !session?.authenticated) return null;

    const barberResult = services.barbers.getById(barberId);
    if (!barberResult.ok) return { status: "error", error: barberResult.error };
    if (!barberResult.value) return { status: "error", error: "NOT_FOUND" };

    const catalogResult = services.services.listByBarberId(barberId);
    if (!catalogResult.ok) {
      return { status: "error", error: catalogResult.error };
    }

    const schedulesResult = services.schedules.listByBarberId(barberId);
    if (!schedulesResult.ok) {
      return { status: "error", error: schedulesResult.error };
    }

    const customerResult = services.customerProfiles.getByUserId(
      session.userId,
    );
    if (!customerResult.ok) {
      return { status: "error", error: customerResult.error };
    }
    if (!customerResult.value) {
      return { status: "error", error: "PROFILE_REQUIRED" };
    }

    return {
      status: "ready",
      value: {
        barber: barberResult.value,
        catalog: catalogResult.value,
        schedules: schedulesResult.value,
        customer: customerResult.value,
      },
    };
  }, [barberId, database, hydrated, reloadToken, session]);

  const today = useMemo(
    () => isoInTehran(new Date(nowIso)).slice(0, 10),
    [nowIso],
  );
  const dates = useMemo(() => buildBookingDates(today), [today]);
  const selectedService =
    context?.status === "ready"
      ? (context.value.catalog.find(
          (service) => service.id === selectedServiceId,
        ) ?? null)
      : null;

  const hookAvailability = useAvailability({
    barberId,
    date: selectedDate,
    durationMinutes: selectedService?.durationMinutes ?? null,
  });
  const activeRaceAvailability =
    raceAvailability &&
    raceAvailability.database === database &&
    raceAvailability.nowIso === nowIso &&
    raceAvailability.date === selectedDate &&
    raceAvailability.serviceId === selectedServiceId
      ? raceAvailability.state
      : null;
  const availability = activeRaceAvailability ?? hookAvailability;

  const availabilityByDate = useMemo(() => {
    void database;
    void nowIso;
    const entries = new Map<string, AvailabilityState>();
    if (!selectedService) return entries;
    for (const date of dates) {
      const result = services.availability.getDay({
        barberId,
        date,
        durationMinutes: selectedService.durationMinutes,
      });
      entries.set(
        date,
        result.ok
          ? { day: result.value, error: null }
          : { day: null, error: result.error },
      );
    }
    return entries;
  }, [barberId, database, dates, nowIso, selectedService]);

  const dateOptions = useMemo<readonly DateChipOption[]>(
    () =>
      dates.map((date) => {
        const entry = availabilityByDate.get(date);
        const status = entry?.day
          ? entry.day.closed
            ? "closed"
            : entry.day.slots.length > 0
              ? "available"
              : "busy"
          : undefined;
        return {
          date,
          status,
          disabled: date < today,
        };
      }),
    [availabilityByDate, dates, today],
  );

  const initialHoursLabel = useMemo(() => {
    if (context?.status !== "ready") return messages.public.todayClosed;
    return todayHoursLabel(context.value.schedules, new Date(nowIso));
  }, [context, nowIso]);

  const selectedSlot =
    availability.day?.slots.find((slot) => slot.startTime === selectedTime) ??
    null;
  const canReview = Boolean(
    context?.status === "ready" &&
    selectedService &&
    selectedDate &&
    selectedSlot,
  );

  useEffect(() => {
    if (
      !hydrated ||
      !context ||
      context.status !== "ready" ||
      resumeChecked.current
    ) {
      return;
    }

    let active = true;
    void Promise.resolve().then(() => {
      if (!active || resumeChecked.current) return;
      resumeChecked.current = true;

      const { customer, catalog } = context.value;
      if (isReloadNavigation()) {
        const lastBookingId = readLastBookingId();
        if (lastBookingId) {
          const result = services.appointments.getById(lastBookingId);
          if (
            result.ok &&
            result.value &&
            result.value.barberId === barberId &&
            result.value.customerId === customer.id
          ) {
            setSuccessAppointment(result.value);
            setCurrentStep(5);
            return;
          }
        }
        clearLastBookingId();
      } else {
        clearLastBookingId();
      }

      const intent = readIntentSafely();
      if (!intent || intent.barberId !== barberId) return;

      const intendedService = intent.serviceId
        ? catalog.find((service) => service.id === intent.serviceId)
        : undefined;
      const intendedDate =
        intent.date && dates.includes(intent.date) ? intent.date : null;
      let restored = false;
      let staleTime = false;
      let validTime = false;

      if (intendedService) {
        setSelectedServiceId(intendedService.id);
        restored = true;
      }
      if (intendedDate) {
        setSelectedDate(intendedDate);
        restored = true;
      }
      if (intendedService && intendedDate && intent.time) {
        const result = services.availability.getDay({
          barberId,
          date: intendedDate,
          durationMinutes: intendedService.durationMinutes,
        });
        validTime =
          result.ok &&
          result.value.slots.some((slot) => slot.startTime === intent.time);
        if (validTime) {
          setSelectedTime(intent.time ?? null);
        } else {
          staleTime = true;
        }
      }

      if (intendedService && intendedDate && validTime) {
        setCurrentStep(4);
        setNotice({ tone: "info", text: messages.customer.booking.resumed });
        return;
      }

      setCurrentStep(0);
      if (staleTime) {
        setNotice({
          tone: "warning",
          text: messages.customer.booking.bookingRace,
        });
      } else if (restored) {
        setNotice({ tone: "info", text: messages.customer.booking.resumed });
      }
    });

    return () => {
      active = false;
    };
  }, [barberId, context, dates, hydrated]);

  useEffect(() => {
    if (
      currentStep === 5 ||
      submitting ||
      !selectedTime ||
      !availability.day ||
      availability.error
    ) {
      return;
    }
    const stillAvailable = availability.day.slots.some(
      (slot) => slot.startTime === selectedTime,
    );
    if (!stillAvailable) {
      const timer = window.setTimeout(() => {
        setSelectedTime(null);
        setNotice({
          tone: "warning",
          text: messages.customer.booking.bookingRace,
        });
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [
    availability.day,
    availability.error,
    currentStep,
    selectedTime,
    submitting,
  ]);

  useEffect(() => {
    if (context?.status === "ready" && selectedServiceId && !selectedService) {
      const timer = window.setTimeout(() => {
        setSelectedServiceId(null);
        setSelectedDate(null);
        setSelectedTime(null);
        setCurrentStep(1);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [context, selectedService, selectedServiceId]);

  const refreshAvailability = () => {
    if (!selectedService || !selectedDate) return;
    const result = services.availability.getDay({
      barberId,
      date: selectedDate,
      durationMinutes: selectedService.durationMinutes,
    });
    setRaceAvailability({
      database,
      nowIso,
      date: selectedDate,
      serviceId: selectedService.id,
      state: result.ok
        ? { day: result.value, error: null }
        : { day: null, error: result.error },
    });
  };

  const selectService = (serviceId: string) => {
    const nextService =
      context?.status === "ready"
        ? context.value.catalog.find((service) => service.id === serviceId)
        : null;
    if (!nextService) return;

    setSelectedServiceId(serviceId);
    setRaceAvailability(null);
    setNotice(null);
    if (selectedDate && selectedTime) {
      const result = services.availability.getDay({
        barberId,
        date: selectedDate,
        durationMinutes: nextService.durationMinutes,
      });
      if (
        !result.ok ||
        !result.value.slots.some((slot) => slot.startTime === selectedTime)
      ) {
        setSelectedTime(null);
      }
    }
  };

  const selectDate = (date: string) => {
    setSelectedDate(date);
    setRaceAvailability(null);
    setNotice(null);
    if (selectedTime && selectedService) {
      const result = services.availability.getDay({
        barberId,
        date,
        durationMinutes: selectedService.durationMinutes,
      });
      if (
        !result.ok ||
        !result.value.slots.some((slot) => slot.startTime === selectedTime)
      ) {
        setSelectedTime(null);
      }
    }
  };

  const selectTime = (time: string) => {
    setSelectedTime(time);
    setNotice(null);
  };

  const handleStepClick = (index: number) => {
    if (submitting || index >= 5) return;
    if (index === 0) {
      setCurrentStep(0);
      return;
    }
    if (index === 1 && context?.status === "ready") {
      setCurrentStep(1);
      return;
    }
    if (index === 2 && selectedService) {
      setCurrentStep(2);
      return;
    }
    if (index === 3 && selectedService && selectedDate) {
      setCurrentStep(3);
      return;
    }
    if (index === 4 && canReview) setCurrentStep(4);
  };

  const handleNext = () => {
    setNotice(null);
    if (currentStep === 0) setCurrentStep(1);
    else if (currentStep === 1 && selectedService) setCurrentStep(2);
    else if (currentStep === 2 && selectedDate) setCurrentStep(3);
    else if (currentStep === 3 && selectedSlot) setCurrentStep(4);
  };

  const handleBack = () => {
    if (submitting) return;
    setNotice(null);
    setCurrentStep((step) => (step > 0 ? ((step - 1) as BookingStepIndex) : 0));
  };

  const handleConfirm = () => {
    if (
      submitLock.current ||
      submitting ||
      context?.status !== "ready" ||
      !selectedService ||
      !selectedDate ||
      !selectedSlot
    ) {
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setNotice(null);

    try {
      const result = services.appointments.bookCustomer({
        id: createAppointmentId(),
        barberId,
        serviceId: selectedService.id,
        customerId: context.value.customer.id,
        date: selectedDate,
        time: selectedTime ?? selectedSlot.startTime,
      });

      if (!result.ok) {
        if (result.error === "SLOT_UNAVAILABLE") {
          setSelectedTime(null);
          setCurrentStep(3);
          refreshAvailability();
          setNotice({
            tone: "warning",
            text: messages.customer.booking.bookingRace,
          });
        } else {
          setNotice({ tone: "error", text: messages.errors[result.error] });
        }
        return;
      }

      clearIntentSafely();
      storeLastBookingId(result.value.id);
      setSuccessAppointment(result.value);
      setCurrentStep(5);
      setNotice(null);
    } catch {
      setNotice({ tone: "error", text: messages.common.errorDescription });
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  };

  const confirmCancellation = () => {
    clearIntentSafely();
    setCancelOpen(false);
    router.push(routes.barberProfile(barberId));
  };

  if (!hydrated || !context) return <BookingSkeleton />;

  if (context.status === "error") {
    if (context.error === "NOT_FOUND") {
      return (
        <EmptyState
          title={messages.customer.booking.notFound}
          description={messages.common.notFoundDescription}
          icon={<Scissors aria-hidden="true" className="size-6" />}
          action={
            <Button asChild withArrow={false}>
              <Link href={routes.barbers}>{messages.common.findBarber}</Link>
            </Button>
          }
        />
      );
    }
    return (
      <div>
        <ErrorState
          description={messages.errors[context.error]}
          onRetry={
            context.error === "PROFILE_REQUIRED"
              ? undefined
              : () => setReloadToken((token) => token + 1)
          }
        />
        {context.error === "PROFILE_REQUIRED" ? (
          <Button
            asChild
            variant="outline"
            className="mt-4 w-full sm:w-auto"
            withArrow={false}
          >
            <Link href={routes.completeProfile}>
              {messages.auth.completeProfileTitle}
            </Link>
          </Button>
        ) : null}
      </div>
    );
  }

  const { barber, catalog, schedules, customer } = context.value;

  if (catalog.length === 0 && currentStep !== 5) {
    return (
      <EmptyState
        title={messages.customer.booking.noServices}
        description={messages.empty.noServices}
        icon={<Scissors aria-hidden="true" className="size-6" />}
        action={
          <Button asChild variant="outline" withArrow={false}>
            <Link href={routes.barberProfile(barberId)}>
              {messages.components.cards.viewProfile}
            </Link>
          </Button>
        }
      />
    );
  }

  const successService = successAppointment
    ? (catalog.find(
        (service) => service.id === successAppointment.serviceId,
      ) ?? {
        id: successAppointment.serviceId,
        barberId: successAppointment.barberId,
        name: successAppointment.serviceName,
        durationMinutes: successAppointment.durationMinutes,
        price: null,
      })
    : null;

  const ctaDisabled =
    (currentStep === 1 && !selectedService) ||
    (currentStep === 2 && !selectedDate) ||
    (currentStep === 3 && !selectedSlot) ||
    (currentStep === 4 && (!canReview || submitting));

  let stepContent: ReactNode;

  switch (currentStep) {
    case 0:
      stepContent = (
        <section aria-labelledby="barber-step-title" className="space-y-4">
          <h2 id="barber-step-title" className="text-xl font-bold">
            {messages.customer.booking.stepBarber}
          </h2>
          <Card className="space-y-5">
            <div className="flex items-start gap-4">
              <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-900">
                <Scissors aria-hidden="true" className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-text-muted">
                  {messages.customer.booking.selectedBarber}
                </p>
                <p className="mt-1 break-words text-lg font-bold text-text-strong">
                  {barber.name}
                </p>
                <TodayHours
                  barberId={barberId}
                  initialSchedule={schedules}
                  initialLabel={initialHoursLabel}
                  className="mt-2"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" withArrow={false}>
                <Link href={routes.barberProfile(barberId)}>
                  {messages.components.cards.viewProfile}
                </Link>
              </Button>
              <Button asChild variant="ghost" withArrow={false}>
                <Link href={routes.barbers}>
                  {messages.customer.booking.changeBarber}
                </Link>
              </Button>
            </div>
          </Card>
        </section>
      );
      break;
    case 1:
      stepContent = (
        <section aria-labelledby="service-step-title" className="space-y-4">
          <div>
            <h2 id="service-step-title" className="text-xl font-bold">
              {messages.customer.booking.stepService}
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              {messages.customer.booking.chooseService}
            </p>
          </div>
          <div className="grid gap-3">
            {catalog.map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                selected={service.id === selectedServiceId}
                onSelect={() => selectService(service.id)}
              />
            ))}
          </div>
          {!selectedService ? (
            <p role="status" className="text-sm text-text-muted">
              {messages.customer.booking.serviceRequired}
            </p>
          ) : null}
        </section>
      );
      break;
    case 2:
      stepContent = (
        <section aria-labelledby="date-step-title" className="space-y-5">
          <div>
            <h2 id="date-step-title" className="text-xl font-bold">
              {messages.customer.booking.stepDate}
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              {messages.customer.booking.chooseDate}
            </p>
          </div>
          <DateChipStrip
            dates={dateOptions}
            value={selectedDate}
            onValueChange={selectDate}
            todayDate={today}
          />
          {selectedDate ? (
            <p className="text-sm font-semibold text-indigo-900">
              {formatJalaliDate(selectedDate)}
            </p>
          ) : null}
          {selectedDate ? (
            <SelectedDayState
              availability={availability}
              onRetry={refreshAvailability}
            />
          ) : null}
        </section>
      );
      break;
    case 3:
      stepContent = (
        <section aria-labelledby="time-step-title" className="space-y-5">
          <div>
            <h2 id="time-step-title" className="text-xl font-bold">
              {messages.customer.booking.stepTime}
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              {messages.customer.booking.chooseTime}
            </p>
            {selectedDate ? (
              <p className="mt-2 text-sm font-semibold text-indigo-900">
                {formatJalaliDate(selectedDate)}
              </p>
            ) : null}
          </div>
          {!selectedDate ? (
            <EmptyState
              title={messages.customer.booking.dateRequired}
              description={messages.customer.booking.chooseDate}
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(2)}
                  withArrow={false}
                >
                  {messages.customer.booking.stepDate}
                </Button>
              }
            />
          ) : availability.error ||
            availability.day?.closed ||
            availability.day?.slots.length === 0 ? (
            <SelectedDayState
              availability={availability}
              onRetry={refreshAvailability}
            />
          ) : (
            <TimeSlotPicker
              slots={(availability.day?.slots ?? []).map((slot) => ({
                value: slot.startTime,
                label: `${slot.startTime}–${slot.endTime}`,
              }))}
              value={selectedTime}
              onValueChange={selectTime}
              label={messages.components.time.chooseSlot}
              emptyMessage={messages.empty.noSlots}
              layout="strip"
            />
          )}
        </section>
      );
      break;
    case 4: {
      const missingSelection = !selectedService
        ? {
            text: messages.customer.booking.serviceRequired,
            step: 1 as BookingStepIndex,
          }
        : !selectedDate
          ? {
              text: messages.customer.booking.dateRequired,
              step: 2 as BookingStepIndex,
            }
          : {
              text: messages.customer.booking.timeRequired,
              step: 3 as BookingStepIndex,
            };
      stepContent = (
        <section aria-labelledby="review-step-title" className="space-y-4">
          <div>
            <h2 id="review-step-title" className="text-xl font-bold">
              {messages.customer.booking.reviewTitle}
            </h2>
            <p className="mt-1 text-sm leading-6 text-text-muted">
              {messages.customer.booking.reviewDescription}
            </p>
          </div>
          {canReview && selectedService && selectedDate && selectedSlot ? (
            <Card>
              <BookingSummary
                barberName={barber.name}
                service={selectedService}
                date={selectedDate}
                startTime={selectedSlot.startTime}
                endTime={selectedSlot.endTime}
                customerName={customer.name}
                customerPhone={customer.phone}
              />
              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: messages.customer.booking.stepBarber,
                    step: 0 as const,
                  },
                  {
                    label: messages.customer.booking.stepService,
                    step: 1 as const,
                  },
                  {
                    label: messages.customer.booking.stepDate,
                    step: 2 as const,
                  },
                  {
                    label: messages.customer.booking.stepTime,
                    step: 3 as const,
                  },
                ].map((item) => (
                  <Button
                    key={item.step}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentStep(item.step)}
                    withArrow={false}
                  >
                    {messages.customer.booking.edit} {item.label}
                  </Button>
                ))}
              </div>
            </Card>
          ) : (
            <EmptyState
              title={missingSelection.text}
              description={messages.customer.booking.reviewDescription}
              action={
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setCurrentStep(missingSelection.step)}
                  withArrow={false}
                >
                  {messages.common.edit}
                </Button>
              }
            />
          )}
        </section>
      );
      break;
    }
    case 5:
      stepContent =
        successAppointment && successService ? (
          <section aria-labelledby="success-title" className="space-y-5">
            <Card className="space-y-5 border-completed/30 bg-completed-soft/35">
              <div className="flex items-start gap-4">
                <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-completed text-white">
                  <CheckCircle2 aria-hidden="true" className="size-6" />
                </span>
                <div>
                  <h2 id="success-title" className="text-xl font-bold">
                    {messages.customer.booking.successTitle}
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-text-muted">
                    {messages.customer.booking.successDescription}
                  </p>
                </div>
              </div>
              <BookingSummary
                barberName={successAppointment.barberName}
                service={successService}
                date={successAppointment.date}
                startTime={successAppointment.time}
                endTime={successAppointment.endTime}
                customerName={customer.name}
                customerPhone={customer.phone}
                appointmentId={successAppointment.id}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <Button asChild withArrow={false}>
                  <Link
                    href={routes.customer.appointment(successAppointment.id)}
                  >
                    {messages.customer.booking.viewAppointment}
                  </Link>
                </Button>
                <Button asChild variant="outline" withArrow={false}>
                  <Link href={routes.customer.dashboard}>
                    {messages.customer.booking.returnDashboard}
                  </Link>
                </Button>
              </div>
            </Card>
          </section>
        ) : (
          <LoadingSkeleton rows={1} />
        );
      break;
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-indigo-700">
            {messages.customer.booking.title}
          </p>
          <h1 className="mt-2 break-words text-2xl font-bold text-text-strong">
            {barber.name}
          </h1>
          <TodayHours
            barberId={barberId}
            initialSchedule={schedules}
            initialLabel={initialHoursLabel}
            className="mt-2"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm" withArrow={false}>
            <Link href={routes.barbers}>
              {messages.customer.booking.changeBarber}
            </Link>
          </Button>
          {currentStep < 5 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setCancelOpen(true)}
              withArrow={false}
            >
              {messages.customer.booking.cancelFlow}
            </Button>
          ) : null}
        </div>
      </Card>

      <BookingStepper
        steps={bookingSteps}
        currentStep={currentStep}
        onStepClick={handleStepClick}
      />

      {notice ? <Notice notice={notice} /> : null}
      {stepContent}

      {currentStep < 5 ? (
        <div className="sticky bottom-24 z-20 md:static">
          <Card className="border-indigo-200/80 bg-surface/95 p-3 shadow-soft backdrop-blur sm:p-4">
            {selectedService ? (
              <div className="mb-3 flex items-center justify-between gap-3 md:hidden">
                <span className="text-xs font-semibold text-text-muted">
                  {messages.public.bookingPrice}
                </span>
                <span className="text-sm font-bold text-indigo-900">
                  {formatPrice(selectedService.price)}
                </span>
              </div>
            ) : null}
            <div className="flex items-center gap-2">
              {currentStep > 0 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={messages.common.back}
                  onClick={handleBack}
                  disabled={submitting}
                  withArrow={false}
                >
                  <ArrowRight aria-hidden="true" className="size-5" />
                </Button>
              ) : null}
              <Button
                type="button"
                className="min-w-0 flex-1"
                size="lg"
                loading={submitting}
                disabled={ctaDisabled}
                onClick={currentStep === 4 ? handleConfirm : handleNext}
                withArrow={false}
              >
                {currentStep === 4
                  ? messages.customer.booking.confirmBooking
                  : messages.common.next}
                {currentStep !== 4 ? (
                  <ArrowLeft aria-hidden="true" className="size-4" />
                ) : null}
              </Button>
            </div>
          </Card>
        </div>
      ) : null}

      <ConfirmationDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={messages.customer.booking.cancelFlowTitle}
        description={messages.customer.booking.cancelFlowDescription}
        confirmLabel={messages.common.cancel}
        cancelLabel={messages.customer.booking.continueBooking}
        tone="danger"
        onConfirm={confirmCancellation}
      />
    </div>
  );
}
