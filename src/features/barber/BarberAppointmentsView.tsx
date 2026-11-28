"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CalendarPlus, SearchX } from "lucide-react";
import { AppointmentStatusBadge } from "@/components/shared/badges/StatusBadges";
import {
  ResponsiveDataTable,
  type DataTableColumn,
} from "@/components/shared/forms/ResponsiveDataTable";
import { EmptyState } from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { PersianDatePicker } from "@/components/ui/calendar/PersianDatePicker";
import { Select } from "@/components/ui/Select";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import {
  filterBarberAppointments,
  type BarberAppointmentEntry,
  type BarberBookingOrigin,
} from "@/services/barber-workspace.service";
import { AppointmentStatus } from "@/domain/types";
import { formatJalaliDate } from "@/utils/jalali";
import { isoInTehran } from "@/utils/time";
import { toPersianDigits } from "@/utils/persian";
import {
  BarberAppointmentFacts,
  BarberAppointmentIdentity,
  BarberOriginBadge,
  BarberPageHeader,
} from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

export function BarberAppointmentsView() {
  const { data, now } = useBarberWorkspace();
  const [date, setDate] = useState<string | null>(null);
  const [status, setStatus] = useState<AppointmentStatus | "ALL">("ALL");
  const [source, setSource] = useState<BarberBookingOrigin | "ALL">("ALL");
  const [name, setName] = useState("");
  const copy = messages.barber.appointments;
  const today = isoInTehran(now).slice(0, 10);
  const filtered = useMemo(
    () =>
      filterBarberAppointments(data.appointments, {
        date: date ?? undefined,
        status: status === "ALL" ? undefined : status,
        source: source === "ALL" ? undefined : source,
        name,
      }),
    [data.appointments, date, name, source, status],
  );

  const columns: DataTableColumn<BarberAppointmentEntry>[] = [
    {
      key: "id",
      header: copy.id,
      cell: (entry) => (
        <span dir="ltr" className="text-xs tabular-nums">
          {toPersianDigits(entry.appointment.id)}
        </span>
      ),
    },
    {
      key: "person",
      header: copy.person,
      cell: (entry) => (
        <BarberAppointmentIdentity
          entry={entry}
          href={routes.barber.appointment(entry.appointment.id)}
        />
      ),
    },
    {
      key: "service",
      header: copy.service,
      cell: (entry) => entry.appointment.serviceName,
    },
    {
      key: "date",
      header: copy.date,
      cell: (entry) => formatJalaliDate(entry.appointment.date),
    },
    {
      key: "start",
      header: copy.start,
      cell: (entry) => (
        <span dir="ltr" className="tabular-nums">
          {toPersianDigits(entry.appointment.time)}
        </span>
      ),
    },
    {
      key: "end",
      header: copy.end,
      cell: (entry) => (
        <span dir="ltr" className="tabular-nums">
          {toPersianDigits(entry.appointment.endTime)}
        </span>
      ),
    },
    {
      key: "status",
      header: copy.status,
      cell: (entry) => (
        <AppointmentStatusBadge status={entry.appointment.status} />
      ),
    },
    {
      key: "source",
      header: copy.source,
      cell: (entry) => <BarberOriginBadge entry={entry} />,
    },
    {
      key: "delay",
      header: copy.delay,
      cell: (entry) =>
        entry.appointment.delayMinutes > 0
          ? `${toPersianDigits(entry.appointment.delayMinutes)} ${messages.formatting.minute}`
          : "—",
    },
    {
      key: "actions",
      header: copy.actions,
      cell: (entry) => (
        <Button asChild size="sm" variant="ghost" withArrow={false}>
          <Link href={routes.barber.appointment(entry.appointment.id)}>
            {copy.details}
          </Link>
        </Button>
      ),
    },
  ];

  const reset = () => {
    setDate(null);
    setStatus("ALL");
    setSource("ALL");
    setName("");
  };

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button asChild>
            <Link href={routes.barber.newAppointment}>
              <CalendarPlus aria-hidden="true" className="size-4" />
              {copy.newBooking}
            </Link>
          </Button>
        }
      />

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold">{copy.filters}</h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            withArrow={false}
            onClick={reset}
          >
            {copy.resetFilters}
          </Button>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <PersianDatePicker
            value={date}
            onValueChange={setDate}
            label={copy.date}
            todayDate={today}
          />
          <Select
            value={status}
            onValueChange={(value) =>
              setStatus(value as AppointmentStatus | "ALL")
            }
            label={copy.status}
            options={[
              { value: "ALL", label: copy.allStatuses },
              ...Object.values(AppointmentStatus).map((value) => ({
                value,
                label: messages.statuses.appointment[value],
              })),
            ]}
          />
          <Select
            value={source}
            onValueChange={(value) =>
              setSource(value as BarberBookingOrigin | "ALL")
            }
            label={copy.source}
            options={[
              { value: "ALL", label: copy.allSources },
              {
                value: "CUSTOMER",
                label: messages.statuses.bookingOrigin.CUSTOMER,
              },
              {
                value: "MANUAL_GUEST",
                label: messages.statuses.bookingOrigin.MANUAL_GUEST,
              },
              {
                value: "CLAIMED_GUEST",
                label: messages.statuses.bookingOrigin.CLAIMED_GUEST,
              },
            ]}
          />
          <Input
            label={copy.name}
            placeholder={copy.namePlaceholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </Card>

      <ResponsiveDataTable
        data={filtered}
        columns={columns}
        getRowId={(entry) => entry.appointment.id}
        caption={copy.title}
        emptyState={
          <EmptyState
            title={copy.empty}
            description={copy.description}
            icon={<SearchX aria-hidden="true" className="size-6" />}
            action={
              <Button
                type="button"
                variant="outline"
                withArrow={false}
                onClick={reset}
              >
                {copy.resetFilters}
              </Button>
            }
          />
        }
        renderMobileCard={(entry) => (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <BarberAppointmentIdentity
                entry={entry}
                href={routes.barber.appointment(entry.appointment.id)}
              />
              <AppointmentStatusBadge status={entry.appointment.status} />
            </div>
            <BarberAppointmentFacts entry={entry} />
            <Button asChild size="sm" variant="outline" withArrow={false}>
              <Link href={routes.barber.appointment(entry.appointment.id)}>
                {copy.details}
              </Link>
            </Button>
          </div>
        )}
      />
    </div>
  );
}
