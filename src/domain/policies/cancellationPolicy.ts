import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { Appointment, CancellationClassification } from "@/domain/types";
import { appointmentStartAt } from "@/utils/time";
import {
  assertBooked,
  isValidAppointmentStart,
  isValidNow,
  MINUTE_MS,
} from "./shared";

export type CancellationActor = "CUSTOMER" | "BARBER";

export interface CancellationInput {
  appointment: Appointment;
  actor: CancellationActor;
  now: Date;
  reason?: string | null;
  barberDelayRemedyAvailable?: boolean;
}

export interface CancellationDecision {
  appointment: Appointment;
  classification: CancellationClassification;
}

export function classifyCancellation(
  input: Pick<
    CancellationInput,
    "appointment" | "actor" | "now" | "barberDelayRemedyAvailable"
  >,
): Result<CancellationClassification, DomainErrorCode> {
  const bookedResult = assertBooked(input.appointment);
  if (!bookedResult.ok) return bookedResult;
  if (!isValidNow(input.now) || !isValidAppointmentStart(input.appointment))
    return err("INVALID_INPUT");

  if (input.actor === "BARBER") return ok("BARBER_REQUEST");
  if (input.actor !== "CUSTOMER") return err("ACCESS_DENIED");
  if (input.barberDelayRemedyAvailable) return ok("BARBER_DELAY");

  const minutesUntilStart =
    (appointmentStartAt(input.appointment).getTime() - input.now.getTime()) /
    MINUTE_MS;
  return ok(
    minutesUntilStart >= policy.CANCEL_CUTOFF_MINUTES
      ? "CUSTOMER_EARLY"
      : "CUSTOMER_LATE",
  );
}

export function cancelAppointment(
  input: CancellationInput,
): Result<CancellationDecision, DomainErrorCode> {
  const classificationResult = classifyCancellation(input);
  if (!classificationResult.ok) return classificationResult;

  const reason = input.reason?.trim() ?? "";
  if (input.actor === "BARBER") {
    if (!reason) return err("CANCELLATION_REASON_REQUIRED");
    if (reason.length > policy.MAX_CANCELLATION_REASON_LENGTH) {
      return err("CANCELLATION_REASON_TOO_LONG");
    }
  }

  const classification = classificationResult.value;
  return ok({
    classification,
    appointment: {
      ...input.appointment,
      status: "CANCELLED",
      cancellationReason: classification,
      cancellationNote: reason || null,
    },
  });
}
