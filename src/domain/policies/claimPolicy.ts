import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentClaim,
  Customer,
  MockSession,
  User,
} from "@/domain/types";
import { BookingSource, ClaimStatus, Role } from "@/domain/types";
import { normalizePhone } from "@/utils/phone";
import { isValidNow } from "./shared";

export type ClaimDecision = "CONFIRM" | "REJECT";

export interface DecideClaimInput {
  appointment: Appointment;
  user: User;
  session: MockSession;
  customer: Customer | null;
  existingClaims: readonly AppointmentClaim[];
  decision: ClaimDecision;
  now: Date;
}

export interface ClaimDecisionResult {
  appointment: Appointment;
  claim: AppointmentClaim;
}

export function decideAppointmentClaim(
  input: DecideClaimInput,
): Result<ClaimDecisionResult, DomainErrorCode> {
  if (!isValidNow(input.now)) return err("INVALID_INPUT");
  if (!input.session.authenticated || input.session.userId !== input.user.id)
    return err("UNAUTHENTICATED");
  if (!input.session.activeSessionRoles.includes(Role.CUSTOMER))
    return err("ACCESS_DENIED");

  const userPhone = normalizePhone(input.user.phone);
  const guestPhone = normalizePhone(input.appointment.guestPhone ?? "");
  if (
    !input.user.phoneVerified ||
    !userPhone ||
    !guestPhone ||
    userPhone !== guestPhone ||
    input.appointment.customerId !== null ||
    input.appointment.bookingSource !== BookingSource.BARBER
  ) {
    return err("CLAIM_INVALID");
  }

  const previousDecision = input.existingClaims.find(
    (claim) =>
      claim.appointmentId === input.appointment.id &&
      (claim.status === ClaimStatus.CONFIRMED ||
        claim.status === ClaimStatus.REJECTED),
  );
  if (previousDecision) return err("CLAIM_ALREADY_DECIDED");

  let nextAppointment = input.appointment;
  if (input.decision === "CONFIRM") {
    if (!input.customer || input.customer.userId !== input.user.id)
      return err("PROFILE_REQUIRED");
    if (normalizePhone(input.customer.phone) !== userPhone)
      return err("CLAIM_INVALID");

    nextAppointment = {
      ...input.appointment,
      customerId: input.customer.id,
      customerName: input.customer.name,
      customerPhone: userPhone,
    };
  } else if (input.decision !== "REJECT") {
    return err("CLAIM_INVALID");
  }

  return ok({
    appointment: nextAppointment,
    claim: {
      appointmentId: input.appointment.id,
      userId: input.user.id,
      status:
        input.decision === "CONFIRM"
          ? ClaimStatus.CONFIRMED
          : ClaimStatus.REJECTED,
      decidedAt: input.now.toISOString(),
    },
  });
}
