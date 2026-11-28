import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { Appointment, AppointmentInternalState } from "@/domain/types";
import { addMinutesToTime, tehranDateTime, timeToMinutes } from "@/utils/time";
import {
  assertBooked,
  calculateNoShowDeadline,
  isAlignedTime,
  isValidAppointmentStart,
  isValidIsoDate,
  isValidNow,
  MINUTE_MS,
} from "./shared";

export interface RescheduleRequest {
  appointmentId: string;
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
}

export interface RescheduleInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  request: RescheduleRequest;
  now: Date;
}

export interface RescheduleDecision {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  consumesAllowance: boolean;
  usesDelayRemedy: boolean;
}

export interface RescheduleEligibility {
  eligible: boolean;
  usesDelayRemedy: boolean;
  consumesAllowance: boolean;
  minutesUntilStart: number | null;
  reason: DomainErrorCode | null;
}

export function getRescheduleEligibility(
  input: Pick<RescheduleInput, "appointment" | "internalState" | "now">,
): RescheduleEligibility {
  const { appointment, internalState } = input;
  const usesDelayRemedy = internalState.barberDelayRemedyAvailable;
  const base = {
    usesDelayRemedy,
    consumesAllowance: !usesDelayRemedy,
    minutesUntilStart: null,
  };

  if (appointment.status !== "BOOKED")
    return { ...base, eligible: false, reason: "APPOINTMENT_NOT_BOOKED" };
  if (!isValidNow(input.now) || !isValidAppointmentStart(appointment))
    return { ...base, eligible: false, reason: "INVALID_INPUT" };
  if (internalState.appointmentId !== appointment.id)
    return { ...base, eligible: false, reason: "INVALID_INPUT" };

  const normallyEligible =
    internalState.rescheduleAvailable && !internalState.claimedGuest;
  if (!usesDelayRemedy && !normallyEligible)
    return { ...base, eligible: false, reason: "RESCHEDULE_NOT_ALLOWED" };

  const minutesUntilStart =
    (tehranDateTime(appointment.date, appointment.time).getTime() -
      input.now.getTime()) /
    MINUTE_MS;
  if (!usesDelayRemedy && internalState.rescheduleAllowanceRemaining <= 0)
    return {
      ...base,
      minutesUntilStart,
      eligible: false,
      reason: "RESCHEDULE_ALLOWANCE_EXHAUSTED",
    };
  if (
    !usesDelayRemedy &&
    minutesUntilStart < policy.RESCHEDULE_CUTOFF_MINUTES
  ) {
    return {
      ...base,
      minutesUntilStart,
      eligible: false,
      reason: "RESCHEDULE_CUTOFF_PASSED",
    };
  }

  return { ...base, minutesUntilStart, eligible: true, reason: null };
}

export function rescheduleAppointment(
  input: RescheduleInput,
): Result<RescheduleDecision, DomainErrorCode> {
  const { appointment, internalState, request } = input;
  if (
    request.appointmentId !== appointment.id ||
    request.barberId !== appointment.barberId ||
    request.serviceId !== appointment.serviceId
  ) {
    return err("INVALID_INPUT");
  }

  const eligibility = getRescheduleEligibility(input);
  if (!eligibility.eligible)
    return err(eligibility.reason ?? "RESCHEDULE_NOT_ALLOWED");
  const usesDelayRemedy = eligibility.usesDelayRemedy;
  const normallyEligible =
    internalState.rescheduleAvailable && !internalState.claimedGuest;

  if (
    !isValidIsoDate(request.date) ||
    !isAlignedTime(request.time) ||
    timeToMinutes(request.time) + appointment.durationMinutes > 1440
  ) {
    return err("INVALID_INPUT");
  }

  const requestedStartAt = tehranDateTime(request.date, request.time);
  if (requestedStartAt.getTime() <= input.now.getTime())
    return err("APPOINTMENT_PAST");

  const endTime = addMinutesToTime(request.time, appointment.durationMinutes);
  const nextAllowance = usesDelayRemedy
    ? internalState.rescheduleAllowanceRemaining
    : internalState.rescheduleAllowanceRemaining - 1;
  const rescheduledAppointment: Appointment = {
    ...appointment,
    date: request.date,
    time: request.time,
    endTime,
    expectedArrivalTime:
      appointment.delayMinutes > 0
        ? addMinutesToTime(request.time, appointment.delayMinutes)
        : null,
  };
  const nextState: AppointmentInternalState = {
    ...internalState,
    rescheduleAllowanceRemaining: nextAllowance,
    rescheduleAvailable: normallyEligible && nextAllowance > 0,
    barberDelayRemedyAvailable: usesDelayRemedy
      ? false
      : internalState.barberDelayRemedyAvailable,
    noShowDeadline: calculateNoShowDeadline(
      rescheduledAppointment,
      internalState,
    ),
  };

  return ok({
    appointment: rescheduledAppointment,
    internalState: nextState,
    consumesAllowance: !usesDelayRemedy,
    usesDelayRemedy,
  });
}
