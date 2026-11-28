import { isActiveAppointment } from "@/domain/policies";
import { isHistoricalConfirmationActive } from "@/domain/policies/shared";
import {
  AppointmentStatus,
  NoShowReviewStatus,
  type NoShowReport,
} from "@/domain/types";
import type { AppointmentRecord } from "@/services/appointment-state";
import { appointmentStartAt } from "@/utils/time";

export const CUSTOMER_APPOINTMENT_TABS = [
  "all",
  "upcoming",
  "arrived",
  "completed",
  "cancelled",
  "noShow",
  "actionRequired",
] as const;

export type CustomerAppointmentTab = (typeof CUSTOMER_APPOINTMENT_TABS)[number];

export interface CustomerAppointmentEntry {
  record: AppointmentRecord;
  noShowReport: NoShowReport | null;
}

export type AppointmentActionKind = "noShow" | "confirmation";

export function parseCustomerAppointmentTab(
  value: string | null | undefined,
): CustomerAppointmentTab {
  return CUSTOMER_APPOINTMENT_TABS.find((tab) => tab === value) ?? "all";
}

export function isUpcomingAppointment(
  entry: CustomerAppointmentEntry,
  now: Date,
): boolean {
  const appointment = entry.record.appointment;
  return (
    isActiveAppointment(appointment) &&
    appointmentStartAt(appointment).getTime() >= now.getTime()
  );
}

export function getRequiredAppointmentAction(
  entry: CustomerAppointmentEntry,
  now: Date,
): AppointmentActionKind | null {
  const { appointment, internalState } = entry.record;
  const report = entry.noShowReport;

  if (
    appointment.status === AppointmentStatus.NO_SHOW &&
    appointment.customerAccepted &&
    report?.status === NoShowReviewStatus.PENDING_CUSTOMER &&
    report.respondedAt === null
  ) {
    return "noShow";
  }

  if (
    appointment.confirmationStatus === "PENDING" &&
    (appointment.status === AppointmentStatus.BOOKED ||
      appointment.status === AppointmentStatus.ARRIVED) &&
    appointmentStartAt(appointment).getTime() >= now.getTime()
  ) {
    const activeConfirmation = isHistoricalConfirmationActive(
      appointment.confirmationStatus,
      {
        appointmentId: appointment.id,
        code: internalState.confirmationCode ?? "",
        expiresAt: internalState.confirmationExpiresAt ?? "",
        attempts: internalState.confirmationAttempts,
      },
      now,
    );
    if (activeConfirmation.ok) return "confirmation";
  }

  return null;
}

function compareStart(
  first: CustomerAppointmentEntry,
  second: CustomerAppointmentEntry,
): number {
  return (
    appointmentStartAt(first.record.appointment).getTime() -
    appointmentStartAt(second.record.appointment).getTime()
  );
}

export function filterCustomerAppointments(
  entries: readonly CustomerAppointmentEntry[],
  tab: CustomerAppointmentTab,
  now: Date,
): CustomerAppointmentEntry[] {
  const filtered = entries.filter((entry) => {
    const status = entry.record.appointment.status;
    switch (tab) {
      case "all":
        return true;
      case "upcoming":
        return isUpcomingAppointment(entry, now);
      case "arrived":
        return status === AppointmentStatus.ARRIVED;
      case "completed":
        return status === AppointmentStatus.COMPLETED;
      case "cancelled":
        return status === AppointmentStatus.CANCELLED;
      case "noShow":
        return status === AppointmentStatus.NO_SHOW;
      case "actionRequired":
        return getRequiredAppointmentAction(entry, now) !== null;
    }
  });

  return filtered.sort((first, second) =>
    tab === "upcoming" || tab === "actionRequired"
      ? compareStart(first, second)
      : compareStart(second, first),
  );
}
