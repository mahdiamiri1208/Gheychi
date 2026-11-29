import type { Service } from "@/domain/types";
import { messages } from "@/messages/fa";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, formatPrice, toPersianDigits } from "@/utils/persian";

export type BookingSummaryService = Pick<
  Service,
  "id" | "name" | "durationMinutes"
> & { price: number | null };

export interface BookingSummaryProps {
  barberName: string;
  service: BookingSummaryService;
  date: string;
  startTime: string;
  endTime: string;
  customerName: string;
  customerPhone?: string;
  appointmentId?: string;
}

export function BookingSummary({
  barberName,
  service,
  date,
  startTime,
  endTime,
  customerName,
  customerPhone,
  appointmentId,
}: BookingSummaryProps) {
  const rows: Array<{
    label: string;
    value: string;
    ltr?: boolean;
  }> = [
    { label: messages.customer.barber, value: barberName },
    { label: messages.components.appointment.service, value: service.name },
    ...(service.price === null
      ? []
      : [
          {
            label: messages.components.cards.price,
            value: formatPrice(service.price),
          },
        ]),
    {
      label: messages.components.cards.duration,
      value: formatDuration(service.durationMinutes),
    },
    { label: messages.public.selectDate, value: formatJalaliDate(date) },
    {
      label: messages.components.time.start,
      value: toPersianDigits(startTime),
      ltr: true,
    },
    {
      label: messages.components.time.end,
      value: toPersianDigits(endTime),
      ltr: true,
    },
  ];

  return (
    <div className="space-y-5">
      {appointmentId ? (
        <div className="rounded-2xl bg-indigo-50 p-4">
          <p className="text-xs font-semibold text-text-muted">
            {messages.customer.booking.appointmentReference}
          </p>
          <p
            dir="ltr"
            className="mt-2 w-fit break-all rounded-lg bg-surface px-3 py-2 font-bold tabular-nums text-indigo-900"
          >
            {toPersianDigits(appointmentId)}
          </p>
        </div>
      ) : null}
      <dl className="grid gap-1">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-100 py-3 last:border-0"
          >
            <dt className="text-sm text-text-muted">{row.label}</dt>
            <dd
              dir={row.ltr ? "ltr" : undefined}
              className="min-w-0 break-words text-sm font-semibold text-text-strong"
            >
              {row.value}
            </dd>
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-between gap-2 py-3">
          <dt className="text-sm text-text-muted">
            {messages.customer.booking.customerIdentity}
          </dt>
          <dd className="min-w-0 break-words text-end text-sm font-semibold text-text-strong">
            <span>{customerName}</span>
            {customerPhone ? (
              <span
                dir="ltr"
                className="mt-1 block text-xs font-normal tabular-nums text-text-muted"
              >
                {toPersianDigits(customerPhone)}
              </span>
            ) : null}
          </dd>
        </div>
      </dl>
    </div>
  );
}
