import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  Customer,
  NoShowReport,
  NoShowReviewStatus,
  User,
} from "@/domain/types";
import { Role } from "@/domain/types";
import {
  assertBooked,
  calculateNoShowDeadline,
  isValidAppointmentStart,
  isValidNow,
  preserveLaterDeadline,
} from "./shared";

export interface MarkNoShowInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  reportingBarberId: string;
  reportId: string;
  customerPhoneVerified: boolean;
  now: Date;
}

export interface NoShowReportDecision {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  report: NoShowReport;
}

export function resolveNoShowDeadline(
  appointment: Pick<Appointment, "date" | "time" | "delayMinutes">,
  internalState: AppointmentInternalState,
): string {
  return preserveLaterDeadline(
    internalState.noShowDeadline,
    calculateNoShowDeadline(appointment, internalState),
  );
}

export function markAppointmentNoShow(
  input: MarkNoShowInput,
): Result<NoShowReportDecision, DomainErrorCode> {
  const bookedResult = assertBooked(input.appointment);
  if (!bookedResult.ok) return bookedResult;
  if (!isValidNow(input.now) || !isValidAppointmentStart(input.appointment))
    return err("INVALID_INPUT");
  if (
    !input.reportId ||
    input.reportingBarberId !== input.appointment.barberId
  ) {
    return err("NO_SHOW_NOT_ALLOWED");
  }
  if (input.internalState.appointmentId !== input.appointment.id)
    return err("INVALID_INPUT");

  const deadline = resolveNoShowDeadline(
    input.appointment,
    input.internalState,
  );
  if (input.now.getTime() < new Date(deadline).getTime())
    return err("NO_SHOW_TOO_EARLY");

  const customerReviewEligible =
    input.appointment.customerId !== null &&
    input.appointment.customerAccepted &&
    input.customerPhoneVerified;
  const status: NoShowReviewStatus = customerReviewEligible
    ? "PENDING_CUSTOMER"
    : "NOT_APPLICABLE";
  const report: NoShowReport = {
    id: input.reportId,
    appointmentId: input.appointment.id,
    reportingBarberId: input.reportingBarberId,
    status,
    reportedAt: input.now.toISOString(),
    respondedAt: null,
  };

  return ok({
    appointment: { ...input.appointment, status: "NO_SHOW" },
    internalState: { ...input.internalState, noShowDeadline: deadline },
    report,
  });
}

export type NoShowResponse = "CONFIRM_ABSENCE" | "DISPUTE";

export interface NoShowResponseInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  report: NoShowReport;
  response: NoShowResponse;
  customerUser: User | null;
  customer: Customer | null;
  now: Date;
}

export interface NoShowResponseDecision {
  report: NoShowReport;
  internalState: AppointmentInternalState;
  penaltyApplied: boolean;
}

export function canRespondToNoShow(
  input: NoShowResponseInput,
): Result<void, DomainErrorCode> {
  if (!isValidNow(input.now) || !isValidAppointmentStart(input.appointment))
    return err("INVALID_INPUT");
  if (
    input.report.respondedAt !== null ||
    input.report.status === "CUSTOMER_CONFIRMED_ABSENCE" ||
    input.report.status === "DISPUTED"
  ) {
    return err("NO_SHOW_RESPONSE_ALREADY_SUBMITTED");
  }
  if (
    input.report.status !== "PENDING_CUSTOMER" ||
    input.appointment.status !== "NO_SHOW"
  ) {
    return err("NO_SHOW_RESPONSE_NOT_ALLOWED");
  }
  if (input.report.appointmentId !== input.appointment.id)
    return err("NO_SHOW_RESPONSE_NOT_ALLOWED");
  if (input.internalState.appointmentId !== input.appointment.id)
    return err("INVALID_INPUT");

  const user = input.customerUser;
  if (
    !user ||
    !user.phoneVerified ||
    !user.roles.includes(Role.CUSTOMER) ||
    !input.customer ||
    input.customer.userId !== user.id ||
    input.appointment.customerId !== input.customer.id ||
    !input.appointment.customerAccepted ||
    user.id === ""
  ) {
    return err("NO_SHOW_RESPONSE_NOT_ALLOWED");
  }

  return ok(undefined);
}

export function respondToNoShow(
  input: NoShowResponseInput,
): Result<NoShowResponseDecision, DomainErrorCode> {
  const eligibility = canRespondToNoShow(input);
  if (!eligibility.ok) return eligibility;

  const status =
    input.response === "CONFIRM_ABSENCE"
      ? "CUSTOMER_CONFIRMED_ABSENCE"
      : "DISPUTED";
  const penaltyApplied =
    status === "CUSTOMER_CONFIRMED_ABSENCE" &&
    !input.internalState.noShowPenaltyApplied;
  const nextState: AppointmentInternalState = {
    ...input.internalState,
    noShowPenaltyApplied:
      input.internalState.noShowPenaltyApplied || penaltyApplied,
  };

  return ok({
    report: {
      ...input.report,
      status,
      respondedAt: input.now.toISOString(),
    },
    internalState: nextState,
    penaltyApplied,
  });
}
