import { policy } from "@/config/policy";
import type { DomainErrorCode } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  AppointmentStatus,
  ConfirmationStatus,
  HistoricalConfirmation,
  WeekDay,
} from "@/domain/types";
import {
  isValidTime,
  rangesOverlap,
  tehranDateTime,
  timeToMinutes,
} from "@/utils/time";
import { weekDayIndex } from "@/utils/jalali";
import { err, ok, type Result } from "@/domain/result";

export const MINUTE_MS = 60_000;

export function isValidNow(now: Date): boolean {
  return now instanceof Date && Number.isFinite(now.getTime());
}

export function isValidIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(0, 0, 0, 0);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isAlignedTime(value: string): boolean {
  return isValidTime(value) && timeToMinutes(value) % policy.SLOT_MINUTES === 0;
}

export function validateWorkInterval(
  startTime: string,
  endTime: string,
  errorCode: DomainErrorCode,
): Result<void, DomainErrorCode> {
  if (!isAlignedTime(startTime) || !isAlignedTime(endTime))
    return err(errorCode);

  const duration = timeToMinutes(endTime) - timeToMinutes(startTime);
  if (duration < policy.MIN_WORK_INTERVAL_MINUTES) return err(errorCode);
  return ok(undefined);
}

export function isActiveAppointment(appointment: Appointment): boolean {
  const activeStatus =
    appointment.status === "BOOKED" || appointment.status === "ARRIVED";
  const activeConfirmation =
    appointment.confirmationStatus === "NOT_REQUIRED" ||
    appointment.confirmationStatus === "CONFIRMED";
  return activeStatus && activeConfirmation;
}

export function isValidAppointmentInterval(
  appointment: Pick<Appointment, "time" | "endTime">,
): boolean {
  return (
    isValidTime(appointment.time) &&
    isValidTime(appointment.endTime) &&
    appointment.time < appointment.endTime
  );
}

export function isValidAppointmentStart(
  appointment: Pick<Appointment, "date" | "time">,
): boolean {
  return isValidIsoDate(appointment.date) && isValidTime(appointment.time);
}

export function appointmentOverlaps(
  appointment: Pick<Appointment, "time" | "endTime">,
  startTime: string,
  endTime: string,
): boolean {
  return rangesOverlap(
    appointment.time,
    appointment.endTime,
    startTime,
    endTime,
  );
}

export function isAppointmentOnWeekday(
  appointment: Pick<Appointment, "date">,
  day: WeekDay,
): boolean {
  return (
    isValidIsoDate(appointment.date) && weekDayIndex(appointment.date) === day
  );
}

export function calculateNoShowDeadline(
  appointment: Pick<Appointment, "date" | "time" | "delayMinutes">,
  state: Pick<AppointmentInternalState, "maximumAnnouncedDelay">,
): string {
  const startAt = tehranDateTime(appointment.date, appointment.time);
  const maximumDelay = Math.max(
    0,
    state.maximumAnnouncedDelay,
    appointment.delayMinutes,
  );
  const deadlineAt =
    startAt.getTime() +
    (maximumDelay + policy.NO_SHOW_GRACE_MINUTES) * MINUTE_MS;
  return new Date(deadlineAt).toISOString();
}

export function preserveLaterDeadline(
  existing: string | null,
  candidate: string,
): string {
  if (!existing) return candidate;
  const existingAt = new Date(existing).getTime();
  return Number.isFinite(existingAt) &&
    existingAt > new Date(candidate).getTime()
    ? existing
    : candidate;
}

export function assertBooked(
  appointment: Appointment,
): Result<void, DomainErrorCode> {
  return appointment.status === "BOOKED"
    ? ok(undefined)
    : err("APPOINTMENT_NOT_BOOKED");
}

export function isActiveConfirmationStatus(
  status: ConfirmationStatus,
): boolean {
  return status === "NOT_REQUIRED" || status === "CONFIRMED";
}

export function isHistoricalConfirmationActive(
  status: ConfirmationStatus,
  confirmation: HistoricalConfirmation | null,
  now: Date,
): Result<void, DomainErrorCode> {
  if (isActiveConfirmationStatus(status)) return ok(undefined);
  if (status !== "PENDING" || !confirmation || !isValidNow(now))
    return err("APPOINTMENT_NOT_ACTIVE");

  const expiresAt = new Date(confirmation.expiresAt).getTime();
  if (
    !Number.isFinite(expiresAt) ||
    now.getTime() >= expiresAt ||
    confirmation.attempts >= policy.CONFIRMATION_MAX_ATTEMPTS
  ) {
    return err("APPOINTMENT_NOT_ACTIVE");
  }
  return ok(undefined);
}

export type ActiveAppointmentStatus = Extract<
  AppointmentStatus,
  "BOOKED" | "ARRIVED"
>;
