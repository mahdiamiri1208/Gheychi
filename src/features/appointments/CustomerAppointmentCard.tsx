"use client";

import { BellRing } from "lucide-react";
import Link from "next/link";
import { AppointmentCard } from "@/components/shared/cards/AppointmentCard";
import { Button } from "@/components/ui";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { CustomerCancellationControl } from "./CustomerCancellationControl";
import {
  CustomerNoShowAction,
  CustomerRatingAction,
  CustomerRescheduleAction,
} from "./CustomerAppointmentInteractions";
import type {
  CustomerAppointmentEntry,
  AppointmentActionKind,
} from "./customer-appointments";

export interface CustomerAppointmentCardProps {
  entry: CustomerAppointmentEntry;
  customerId: string;
  actionKind?: AppointmentActionKind | null;
}

export function CustomerAppointmentCard({
  entry,
  customerId,
  actionKind = null,
}: CustomerAppointmentCardProps) {
  const { appointment, internalState } = entry.record;
  const report = entry.noShowReport;
  const notice =
    actionKind === "noShow"
      ? messages.customer.pendingNoShow
      : actionKind === "confirmation"
        ? messages.customer.pendingConfirmation
        : null;

  return (
    <div className="min-w-0">
      {notice ? (
        <div className="mb-2 flex items-center gap-2 rounded-2xl bg-warning-soft px-4 py-3 text-sm font-semibold text-warning">
          <BellRing aria-hidden="true" className="size-4 shrink-0" />
          <p>{notice}</p>
        </div>
      ) : null}
      <AppointmentCard
        appointment={appointment}
        href={routes.customer.appointment(appointment.id)}
        noShowReviewStatus={report?.status}
        action={
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              asChild
              variant="outline"
              className="w-full sm:w-auto"
              withArrow={false}
            >
              <Link href={routes.customer.appointment(appointment.id)}>
                {messages.common.viewDetails}
              </Link>
            </Button>
            {appointment.status === "BOOKED" ? (
              <>
                <div className="w-full sm:w-auto">
                  <CustomerRescheduleAction
                    appointment={appointment}
                    internalState={internalState}
                  />
                </div>
                <CustomerCancellationControl
                  appointment={appointment}
                  internalState={internalState}
                  customerId={customerId}
                  buttonClassName="w-full text-danger hover:bg-danger-soft hover:text-danger sm:w-auto"
                />
              </>
            ) : null}
            {appointment.status === "COMPLETED" ? (
              <div className="w-full sm:w-auto">
                <CustomerRatingAction appointment={appointment} />
              </div>
            ) : null}
            {appointment.status === "NO_SHOW" ? (
              <div className="w-full">
                <CustomerNoShowAction
                  appointment={appointment}
                  reportStatus={report?.status ?? null}
                />
              </div>
            ) : null}
          </div>
        }
      />
    </div>
  );
}
