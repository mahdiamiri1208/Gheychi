"use client";

import { ArrowRight, FileQuestion, ShieldX } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
  ConfirmationStatusBadge,
  NoShowReviewStatusBadge,
} from "@/components/shared/badges";
import {
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button, Card } from "@/components/ui";
import { routes } from "@/config/routes";
import {
  AppointmentStatus,
  ConfirmationStatus,
  type NoShowReport,
} from "@/domain/types";
import { messages } from "@/messages/fa";
import type { AppointmentRecord } from "@/services/appointment-state";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";
import { AppointmentLifecycle } from "./AppointmentLifecycle";
import {
  CustomerHistoricalConfirmationAction,
  CustomerNoShowAction,
  CustomerRatingAction,
  CustomerRescheduleAction,
} from "./CustomerAppointmentInteractions";
import { CustomerCancellationControl } from "./CustomerCancellationControl";
import { useCustomerAppointment } from "./useCustomerAppointment";

function DetailsHeader() {
  return (
    <header className="space-y-3">
      <Link
        href={routes.customer.appointments}
        className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
        {messages.common.back}
      </Link>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {messages.customer.detailsTitle}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.routes.customerAppointment.description}
        </p>
      </div>
    </header>
  );
}

function DetailItem({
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

function AppointmentStateCard({
  title,
  description,
  denied = false,
}: {
  title: string;
  description: string;
  denied?: boolean;
}) {
  const Icon = denied ? ShieldX : FileQuestion;
  return (
    <Card className="text-center">
      <div className="mx-auto mb-5 inline-flex size-16 items-center justify-center rounded-3xl bg-warning-soft text-warning">
        <Icon aria-hidden="true" className="size-7" />
      </div>
      <h2 className="text-xl font-bold leading-8 text-text-strong">{title}</h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-text-muted">
        {description}
      </p>
      <Button asChild variant="outline" className="mt-6" withArrow={false}>
        <Link href={routes.customer.appointments}>
          {messages.nav.customerAppointments}
        </Link>
      </Button>
    </Card>
  );
}

export interface CustomerAppointmentDetailsViewProps {
  appointmentId: string;
}

export function CustomerAppointmentDetailsView({
  appointmentId,
}: CustomerAppointmentDetailsViewProps) {
  const state = useCustomerAppointment(appointmentId);

  return (
    <div className="space-y-6">
      <DetailsHeader />
      {state.status === "loading" ? <LoadingSkeleton rows={2} /> : null}
      {state.status === "error" ? (
        <div className="space-y-4">
          <h2 className="sr-only">{messages.common.errorTitle}</h2>
          <ErrorState
            title={messages.customer.loadAppointmentError}
            description={messages.errors[state.error]}
            onRetry={state.retry}
            retrying={false}
          />
        </div>
      ) : null}
      {state.status === "notFound" ? (
        <AppointmentStateCard
          title={messages.common.notFound}
          description={messages.common.notFoundDescription}
        />
      ) : null}
      {state.status === "denied" ? (
        <AppointmentStateCard
          title={messages.common.accessDenied}
          description={messages.customer.ownershipDenied}
          denied
        />
      ) : null}
      {state.status === "ready" ? (
        <AppointmentDetails
          record={state.data.record}
          noShowReport={state.data.noShowReport}
          customerId={state.data.customerId}
        />
      ) : null}
    </div>
  );
}

function AppointmentDetails({
  record,
  noShowReport,
  customerId,
}: {
  record: AppointmentRecord;
  noShowReport: NoShowReport | null;
  customerId: string;
}) {
  const { appointment, internalState } = record;
  const showDelay =
    appointment.status === AppointmentStatus.BOOKED ||
    appointment.status === AppointmentStatus.ARRIVED ||
    appointment.delayMinutes > 0;
  const showCancellation =
    appointment.status === AppointmentStatus.CANCELLED ||
    appointment.cancellationReason !== null;

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-5 lg:col-span-2">
        <Card className="space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-text-muted">
                {messages.components.appointment.reference}
              </p>
              <p
                dir="ltr"
                className="mt-1 w-fit max-w-full break-all rounded-lg bg-indigo-50 px-2 py-1 text-sm font-bold tabular-nums text-text-strong"
              >
                {toPersianDigits(appointment.id)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <BookingSourceBadge source={appointment.bookingSource} />
              <AppointmentStatusBadge status={appointment.status} />
            </div>
          </div>

          <h2 className="text-lg font-bold leading-7 text-text-strong">
            {messages.customer.appointmentInfo}
          </h2>
          <dl className="grid gap-3 sm:grid-cols-2">
            <DetailItem label={messages.customer.barber}>
              <Link
                href={routes.barberProfile(appointment.barberId)}
                className="rounded-sm text-indigo-700 underline decoration-indigo-200 underline-offset-4 hover:decoration-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {appointment.barberName}
              </Link>
            </DetailItem>
            <DetailItem label={messages.components.appointment.service}>
              {appointment.serviceName}
            </DetailItem>
            <DetailItem label={messages.components.cards.duration}>
              {formatDuration(appointment.durationMinutes)}
            </DetailItem>
            <DetailItem label={messages.components.appointment.dateAndTime}>
              {formatJalaliDate(appointment.date)}
            </DetailItem>
            <DetailItem label={messages.customer.scheduledTime}>
              <span dir="ltr" className="tabular-nums">
                {toPersianDigits(appointment.time)}{" "}
                {messages.components.time.to}{" "}
                {toPersianDigits(appointment.endTime)}
              </span>
            </DetailItem>
            {appointment.confirmationStatus !==
            ConfirmationStatus.NOT_REQUIRED ? (
              <DetailItem label={messages.components.appointment.confirmation}>
                <ConfirmationStatusBadge
                  status={appointment.confirmationStatus}
                />
              </DetailItem>
            ) : null}
          </dl>
        </Card>

        {showDelay ? (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold leading-7 text-text-strong">
              {messages.booking.delay}
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label={messages.components.appointment.delay}>
                {toPersianDigits(appointment.delayMinutes)}{" "}
                {messages.components.appointment.delayMinutes}
              </DetailItem>
              {appointment.expectedArrivalTime ? (
                <DetailItem
                  label={messages.components.appointment.expectedArrival}
                >
                  <span dir="ltr" className="tabular-nums">
                    {toPersianDigits(appointment.expectedArrivalTime)}
                  </span>
                </DetailItem>
              ) : null}
            </dl>
          </Card>
        ) : null}

        {showCancellation ? (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold leading-7 text-text-strong">
              {messages.customer.cancellationInfo}
            </h2>
            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label={messages.customer.cancellationClassification}>
                {appointment.cancellationReason ? (
                  messages.statuses.cancellation[appointment.cancellationReason]
                ) : (
                  <AppointmentStatusBadge
                    status={AppointmentStatus.CANCELLED}
                  />
                )}
              </DetailItem>
              {appointment.cancellationNote ? (
                <DetailItem label={messages.customer.cancellationNote}>
                  {appointment.cancellationNote}
                </DetailItem>
              ) : null}
            </dl>
          </Card>
        ) : null}

        {appointment.status === AppointmentStatus.NO_SHOW ? (
          <Card className="space-y-4">
            <h2 className="text-lg font-bold leading-7 text-text-strong">
              {messages.customer.noShowInfo}
            </h2>
            {noShowReport ? (
              <NoShowReviewStatusBadge status={noShowReport.status} />
            ) : (
              <AppointmentStatusBadge status={AppointmentStatus.NO_SHOW} />
            )}
          </Card>
        ) : null}
      </div>

      <Card className="h-fit space-y-5">
        <AppointmentLifecycle status={appointment.status} />
        {appointment.status === AppointmentStatus.BOOKED ? (
          <div className="space-y-3 border-t border-indigo-100 pt-5">
            <CustomerRescheduleAction
              appointment={appointment}
              internalState={internalState}
            />
            <CustomerCancellationControl
              appointment={appointment}
              internalState={internalState}
              customerId={customerId}
              buttonVariant="outline"
              fullWidth
            />
          </div>
        ) : null}
        {appointment.status === AppointmentStatus.ARRIVED ||
        appointment.status === AppointmentStatus.COMPLETED ? (
          <div className="space-y-3 border-t border-indigo-100 pt-5">
            <h2 className="text-lg font-bold leading-7 text-text-strong">
              {appointment.status === AppointmentStatus.ARRIVED
                ? messages.customer.lifecycleArrived
                : messages.customer.lifecycleCompleted}
            </h2>
            <AppointmentStatusBadge status={appointment.status} />
            {appointment.status === AppointmentStatus.COMPLETED ? (
              <CustomerRatingAction appointment={appointment} />
            ) : null}
          </div>
        ) : null}
        {appointment.status === AppointmentStatus.NO_SHOW ? (
          <div className="border-t border-indigo-100 pt-5">
            <CustomerNoShowAction
              appointment={appointment}
              reportStatus={noShowReport?.status ?? null}
            />
          </div>
        ) : null}
        <div className="border-t border-indigo-100 pt-5">
          <CustomerHistoricalConfirmationAction
            appointment={appointment}
            internalState={internalState}
          />
        </div>
      </Card>
    </div>
  );
}
