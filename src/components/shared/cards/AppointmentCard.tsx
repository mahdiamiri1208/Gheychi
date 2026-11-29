import { CalendarDays, Clock3, TriangleAlert } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Appointment, NoShowReviewStatus } from "@/domain/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  AppointmentStatusBadge,
  BookingSourceBadge,
  ConfirmationStatusBadge,
  NoShowReviewStatusBadge,
} from "../badges";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { formatJalaliDate } from "@/utils/jalali";
import { formatDuration, toPersianDigits } from "@/utils/persian";

export interface AppointmentCardProps {
  appointment: Appointment;
  dateLabel?: string;
  href?: string;
  action?: ReactNode;
  showBookingSource?: boolean;
  noShowReviewStatus?: NoShowReviewStatus;
  className?: string;
}

export function AppointmentCard({
  appointment,
  dateLabel,
  href,
  action,
  showBookingSource = true,
  noShowReviewStatus,
  className,
}: AppointmentCardProps) {
  const personName =
    appointment.customerName ?? appointment.guestName ?? messages.booking.guest;

  return (
    <Card className={cn("space-y-5", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-text-muted">
            {messages.components.appointment.reference}
          </p>
          <p className="mt-1 break-all font-bold text-text-strong">
            {toPersianDigits(appointment.id)}
          </p>
        </div>
        <AppointmentStatusBadge status={appointment.status} />
      </div>
      <div className="space-y-3 text-sm">
        <div className="flex items-start gap-3">
          <CalendarDays
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-indigo-600"
          />
          <div>
            <p className="font-semibold text-text-strong">
              {dateLabel ?? toPersianDigits(formatJalaliDate(appointment.date))}
            </p>
            <p
              dir="ltr"
              className="mt-1 w-fit rounded-lg bg-indigo-50 px-2 py-1 text-xs tabular-nums text-text-body"
            >
              {toPersianDigits(appointment.time)} {messages.components.time.to}{" "}
              {toPersianDigits(appointment.endTime)}
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Clock3
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-indigo-600"
          />
          <div className="min-w-0">
            <p className="break-words font-semibold text-text-strong">
              {appointment.serviceName}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {appointment.barberName} · {personName} ·{" "}
              {formatDuration(appointment.durationMinutes)}
            </p>
          </div>
        </div>
        {appointment.delayMinutes > 0 ? (
          <div className="flex items-start gap-3 rounded-2xl bg-warning-soft px-3 py-3 text-warning">
            <TriangleAlert
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0"
            />
            <div>
              <p className="font-semibold">
                {messages.components.appointment.delay}:{" "}
                {toPersianDigits(appointment.delayMinutes)}{" "}
                {messages.components.appointment.delayMinutes}
              </p>
              {appointment.expectedArrivalTime ? (
                <p className="mt-1 text-xs">
                  {messages.components.appointment.expectedArrival}:{" "}
                  <span dir="ltr">
                    {toPersianDigits(appointment.expectedArrivalTime)}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {showBookingSource ? (
          <BookingSourceBadge source={appointment.bookingSource} />
        ) : null}
        {appointment.confirmationStatus !== "NOT_REQUIRED" ? (
          <ConfirmationStatusBadge status={appointment.confirmationStatus} />
        ) : null}
        {noShowReviewStatus ? (
          <NoShowReviewStatusBadge status={noShowReviewStatus} />
        ) : null}
      </div>
      {action ? (
        <div className="border-t border-indigo-100 pt-4">{action}</div>
      ) : href ? (
        <Button asChild variant="ghost" fullWidth withArrow={false}>
          <Link href={href}>{messages.common.viewDetails}</Link>
        </Button>
      ) : null}
    </Card>
  );
}
