import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  DelayHistoryEntry,
} from "@/domain/types";
import { addMinutesToTime } from "@/utils/time";
import {
  calculateNoShowDeadline,
  isValidAppointmentStart,
  isValidNow,
  preserveLaterDeadline,
} from "./shared";

export interface ApplyDelayInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  delayMinutes: number | null;
  now: Date;
}

export interface DelayDecision {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  historyEntry: DelayHistoryEntry;
}

export function applyAppointmentDelay(
  input: ApplyDelayInput,
): Result<DelayDecision, DomainErrorCode> {
  if (input.appointment.status !== "BOOKED") return err("DELAY_NOT_ALLOWED");
  if (!isValidNow(input.now) || !isValidAppointmentStart(input.appointment))
    return err("INVALID_INPUT");
  if (input.internalState.appointmentId !== input.appointment.id)
    return err("INVALID_INPUT");
  if (
    input.delayMinutes !== null &&
    (!Number.isInteger(input.delayMinutes) || input.delayMinutes <= 0)
  ) {
    return err("INVALID_DELAY");
  }

  const removing = input.delayMinutes === null;
  const delayMinutes = input.delayMinutes ?? 0;
  const historyEntry: DelayHistoryEntry = {
    at: input.now.toISOString(),
    delayMinutes,
    action: removing
      ? "REMOVED"
      : input.appointment.delayMinutes > 0
        ? "UPDATED"
        : "ANNOUNCED",
  };
  const maximumAnnouncedDelay = Math.max(
    input.internalState.maximumAnnouncedDelay,
    input.appointment.delayMinutes,
    delayMinutes,
  );
  const nextAppointment: Appointment = {
    ...input.appointment,
    delayMinutes,
    expectedArrivalTime: removing
      ? null
      : addMinutesToTime(input.appointment.time, delayMinutes),
  };
  const calculatedDeadline = calculateNoShowDeadline(nextAppointment, {
    maximumAnnouncedDelay,
  });
  const nextState: AppointmentInternalState = {
    ...input.internalState,
    rescheduleAvailable: removing
      ? input.internalState.rescheduleAvailable
      : true,
    barberDelayRemedyAvailable: removing
      ? input.internalState.barberDelayRemedyAvailable
      : true,
    maximumAnnouncedDelay,
    noShowDeadline: preserveLaterDeadline(
      input.internalState.noShowDeadline,
      calculatedDeadline,
    ),
    delayHistory: [...input.internalState.delayHistory, historyEntry],
  };

  return ok({
    appointment: nextAppointment,
    internalState: nextState,
    historyEntry,
  });
}

export function removeAppointmentDelay(
  input: Omit<ApplyDelayInput, "delayMinutes">,
): Result<DelayDecision, DomainErrorCode> {
  return applyAppointmentDelay({ ...input, delayMinutes: null });
}
