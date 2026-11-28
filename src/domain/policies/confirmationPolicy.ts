import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  ConfirmationStatus,
  HistoricalConfirmation,
} from "@/domain/types";
import { ConfirmationStatus as ConfirmationStatuses } from "@/domain/types";
import { isValidNow, MINUTE_MS } from "./shared";

export interface ConfirmationDecision {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  historicalConfirmation: HistoricalConfirmation;
}

export interface VerifyConfirmationInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  historicalConfirmation: HistoricalConfirmation;
  code: string;
  now: Date;
}

export function isValidConfirmationCode(code: string): boolean {
  return new RegExp(`^\\d{${policy.OTP_LENGTH}}$`).test(code);
}

export function createHistoricalConfirmation(
  appointmentId: string,
  now: Date,
  code: string = policy.MOCK_OTP,
): Result<HistoricalConfirmation, DomainErrorCode> {
  if (!appointmentId || !isValidNow(now) || !isValidConfirmationCode(code))
    return err("INVALID_INPUT");
  return ok({
    appointmentId,
    code,
    expiresAt: new Date(
      now.getTime() + policy.CONFIRMATION_TTL_MINUTES * MINUTE_MS,
    ).toISOString(),
    attempts: 0,
  });
}

export function getHistoricalConfirmationStatus(
  status: ConfirmationStatus,
  confirmation: HistoricalConfirmation | null,
  now: Date,
): Result<ConfirmationStatus, DomainErrorCode> {
  if (!isValidNow(now)) return err("INVALID_INPUT");
  if (status !== ConfirmationStatuses.PENDING) return ok(status);
  if (!confirmation) return err("CONFIRMATION_NOT_PENDING");

  const expiresAt = new Date(confirmation.expiresAt).getTime();
  if (!Number.isFinite(expiresAt)) return err("CONFIRMATION_EXPIRED");
  return ok(
    now.getTime() >= expiresAt
      ? ConfirmationStatuses.EXPIRED
      : ConfirmationStatuses.PENDING,
  );
}

export function verifyHistoricalConfirmation(
  input: VerifyConfirmationInput,
): Result<ConfirmationDecision, DomainErrorCode> {
  if (!isValidNow(input.now)) return err("INVALID_INPUT");
  if (
    input.appointment.confirmationStatus !== ConfirmationStatuses.PENDING ||
    input.internalState.appointmentId !== input.appointment.id ||
    input.historicalConfirmation.appointmentId !== input.appointment.id
  ) {
    return err("CONFIRMATION_NOT_PENDING");
  }
  const expiresAt = new Date(input.historicalConfirmation.expiresAt).getTime();
  if (!Number.isFinite(expiresAt) || input.now.getTime() >= expiresAt) {
    return err("CONFIRMATION_EXPIRED");
  }
  if (
    input.historicalConfirmation.attempts >= policy.CONFIRMATION_MAX_ATTEMPTS
  ) {
    return err("CONFIRMATION_ATTEMPTS_EXCEEDED");
  }
  if (input.code !== input.historicalConfirmation.code)
    return err("CONFIRMATION_INVALID_CODE");

  return ok({
    appointment: {
      ...input.appointment,
      confirmationStatus: ConfirmationStatuses.CONFIRMED,
    },
    internalState: {
      ...input.internalState,
      confirmationCode: input.historicalConfirmation.code,
      confirmationExpiresAt: input.historicalConfirmation.expiresAt,
      confirmationAttempts: input.historicalConfirmation.attempts,
    },
    historicalConfirmation: input.historicalConfirmation,
  });
}

export function incrementConfirmationAttempts(
  confirmation: HistoricalConfirmation,
): HistoricalConfirmation {
  return {
    ...confirmation,
    attempts: Math.min(
      policy.CONFIRMATION_MAX_ATTEMPTS,
      confirmation.attempts + 1,
    ),
  };
}

export function rejectHistoricalConfirmation(
  status: ConfirmationStatus,
  confirmation: HistoricalConfirmation | null,
  now: Date,
): Result<ConfirmationStatus, DomainErrorCode> {
  if (
    !isValidNow(now) ||
    status !== ConfirmationStatuses.PENDING ||
    !confirmation
  ) {
    return err("CONFIRMATION_NOT_PENDING");
  }
  const expiresAt = new Date(confirmation.expiresAt).getTime();
  if (!Number.isFinite(expiresAt) || now.getTime() >= expiresAt)
    return err("CONFIRMATION_EXPIRED");
  return ok(ConfirmationStatuses.REJECTED);
}

export function expireHistoricalConfirmation(
  status: ConfirmationStatus,
  confirmation: HistoricalConfirmation | null,
  now: Date,
): Result<ConfirmationStatus, DomainErrorCode> {
  if (
    !isValidNow(now) ||
    status !== ConfirmationStatuses.PENDING ||
    !confirmation
  ) {
    return err("CONFIRMATION_NOT_PENDING");
  }
  const expiresAt = new Date(confirmation.expiresAt).getTime();
  if (!Number.isFinite(expiresAt) || now.getTime() < expiresAt)
    return err("CONFIRMATION_NOT_PENDING");
  return ok(ConfirmationStatuses.EXPIRED);
}
