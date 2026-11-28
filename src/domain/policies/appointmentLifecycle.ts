import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentStatus,
  HistoricalConfirmation,
} from "@/domain/types";
import { isHistoricalConfirmationActive, isValidNow } from "./shared";

export { isActiveAppointment } from "./shared";

export interface TransitionInput {
  appointment: Appointment;
  targetStatus: AppointmentStatus;
  now: Date;
  historicalConfirmation?: HistoricalConfirmation | null;
}

export function transitionAppointment(
  input: TransitionInput,
): Result<Appointment, DomainErrorCode> {
  if (!isValidNow(input.now)) return err("INVALID_INPUT");

  const allowedTransitions: Partial<
    Record<AppointmentStatus, readonly AppointmentStatus[]>
  > = {
    BOOKED: ["ARRIVED", "CANCELLED", "NO_SHOW"],
    ARRIVED: ["COMPLETED"],
  };
  const allowed = allowedTransitions[input.appointment.status] ?? [];
  if (!allowed.includes(input.targetStatus)) return err("INVALID_TRANSITION");

  if (input.targetStatus === "ARRIVED" || input.targetStatus === "COMPLETED") {
    const activeResult = isHistoricalConfirmationActive(
      input.appointment.confirmationStatus,
      input.historicalConfirmation ?? null,
      input.now,
    );
    if (!activeResult.ok) return activeResult;
  }

  return ok({ ...input.appointment, status: input.targetStatus });
}

export function canTransitionAppointment(
  input: TransitionInput,
): Result<void, DomainErrorCode> {
  const result = transitionAppointment(input);
  return result.ok ? ok(undefined) : result;
}

export function isTransitionAllowed(input: TransitionInput): boolean {
  return transitionAppointment(input).ok;
}
