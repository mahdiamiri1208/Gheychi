"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BookingSourceBadge } from "@/components/shared/badges/StatusBadges";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import {
  appointmentPersonName,
  bookingOrigin,
  type BarberAppointmentEntry,
} from "@/services/barber-workspace.service";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration } from "@/utils/persian";
import { toPersianDigits } from "@/utils/persian";

export function BarberPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-text-strong sm:text-3xl">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-text-muted">
          {description}
        </p>
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </header>
  );
}

export function BarberOriginBadge({
  entry,
}: {
  entry: BarberAppointmentEntry;
}) {
  return (
    <BookingSourceBadge
      source={entry.appointment.bookingSource}
      claimed={bookingOrigin(entry) === "CLAIMED_GUEST"}
    />
  );
}

export function BarberAppointmentIdentity({
  entry,
  href,
}: {
  entry: BarberAppointmentEntry;
  href?: string;
}) {
  const appointment = entry.appointment;
  const name =
    appointmentPersonName(appointment) || messages.components.navigation.guest;
  return (
    <div className="min-w-0 space-y-2">
      {href ? (
        <Link
          href={href}
          className="block break-words font-bold text-text-strong hover:text-indigo-700"
        >
          {name}
        </Link>
      ) : (
        <p className="break-words font-bold text-text-strong">{name}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <BarberOriginBadge entry={entry} />
        <span
          className="max-w-full break-all text-xs text-text-muted"
          dir="ltr"
        >
          {toPersianDigits(appointment.id)}
        </span>
      </div>
    </div>
  );
}

export function BarberAppointmentFacts({
  entry,
}: {
  entry: BarberAppointmentEntry;
}) {
  const appointment = entry.appointment;
  return (
    <dl className="grid gap-2 text-xs leading-5 text-text-muted sm:grid-cols-2">
      <div>
        <dt className="sr-only">{messages.barber.appointments.service}</dt>
        <dd>{appointment.serviceName}</dd>
      </div>
      <div>
        <dt className="sr-only">{messages.barber.appointments.date}</dt>
        <dd>{formatJalaliDate(appointment.date)}</dd>
      </div>
      <div>
        <dt className="sr-only">{messages.barber.appointments.start}</dt>
        <dd dir="ltr" className="text-start tabular-nums">
          {toPersianDigits(appointment.time)} تا{" "}
          {toPersianDigits(appointment.endTime)}
        </dd>
      </div>
      <div>
        <dt className="sr-only">{messages.components.cards.duration}</dt>
        <dd>{formatDuration(appointment.durationMinutes)}</dd>
      </div>
      {appointment.delayMinutes > 0 ? (
        <div>
          <dt className="sr-only">{messages.barber.appointments.delay}</dt>
          <dd>
            {toPersianDigits(appointment.delayMinutes)}{" "}
            {messages.formatting.minute}
          </dd>
        </div>
      ) : null}
    </dl>
  );
}

export function BarberAppointmentLink({
  entry,
}: {
  entry: BarberAppointmentEntry;
}) {
  return (
    <Link
      href={routes.barber.appointment(entry.appointment.id)}
      className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
    >
      {messages.barber.appointments.details}
    </Link>
  );
}
