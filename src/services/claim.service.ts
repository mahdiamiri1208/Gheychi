import { decideAppointmentClaim, type ClaimDecision } from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type {
  Appointment,
  AppointmentClaim,
  ClaimStatus,
  MockSession,
} from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface DecideClaimInput {
  appointmentId: string;
  userId: string;
  session: MockSession;
  decision: ClaimDecision;
}

export class ClaimService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<AppointmentClaim[]> {
    return this.repositories.claims.list();
  }

  get(appointmentId: string, userId: string): Result<AppointmentClaim | null> {
    return this.repositories.claims.get(appointmentId, userId);
  }

  listByUserId(userId: string): Result<AppointmentClaim[]> {
    return this.repositories.claims.listByUserId(userId);
  }

  listByStatus(status: ClaimStatus): Result<AppointmentClaim[]> {
    return this.repositories.claims.listByStatus(status);
  }

  decide(input: DecideClaimInput): Result<{
    appointment: Appointment;
    claim: AppointmentClaim;
  }> {
    const record = loadAppointment(this.repositories, input.appointmentId);
    if (!record.ok) return record;

    const user = this.repositories.auth.findById(input.userId);
    if (!user.ok) return user;
    if (!user.value) return err("NOT_FOUND");

    const customer = this.repositories.customers.getByUserId(input.userId);
    if (!customer.ok) return customer;
    const claims = this.repositories.claims.list();
    if (!claims.ok) return claims;

    const decision = decideAppointmentClaim({
      appointment: record.value.appointment,
      user: user.value,
      session: input.session,
      customer: customer.value,
      existingClaims: claims.value,
      decision: input.decision,
      now: this.now(),
    });
    if (!decision.ok) return decision;

    let appointment = decision.value.appointment;
    if (input.decision === "CONFIRM") {
      const updated = this.repositories.appointments.update(
        input.appointmentId,
        {
          customerId: appointment.customerId,
          customerName: appointment.customerName,
          customerPhone: appointment.customerPhone,
        },
      );
      if (!updated.ok) return updated;
      appointment = updated.value;
    }

    const claim = this.repositories.claims.put(decision.value.claim);
    if (!claim.ok) return claim;

    if (input.decision === "CONFIRM") {
      const state = this.repositories.appointments.saveInternalState({
        ...record.value.internalState,
        claimedGuest: true,
      });
      if (!state.ok) return state;
    }

    return ok({ appointment, claim: claim.value });
  }
}
