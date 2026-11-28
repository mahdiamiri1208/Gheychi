import {
  applyAppointmentDelay,
  removeAppointmentDelay,
  type DelayDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface AppointmentDelayInput {
  appointmentId: string;
  barberId: string;
}

export class AppointmentDelayService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  applyDelay(
    input: AppointmentDelayInput,
    delayMinutes: number,
  ): Result<DelayDecision> {
    return this.persist(input, delayMinutes);
  }

  removeDelay(input: AppointmentDelayInput): Result<DelayDecision> {
    return this.persist(input, null);
  }

  private persist(
    input: AppointmentDelayInput,
    delayMinutes: number | null,
  ): Result<DelayDecision> {
    const record = loadAppointment(this.repositories, input.appointmentId);
    if (!record.ok) return record;
    if (record.value.appointment.barberId !== input.barberId)
      return err("ACCESS_DENIED");

    const policyInput = {
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      now: this.now(),
    };
    const decision =
      delayMinutes === null
        ? removeAppointmentDelay(policyInput)
        : applyAppointmentDelay({ ...policyInput, delayMinutes });
    if (!decision.ok) return decision;

    const updated = this.repositories.appointments.update(input.appointmentId, {
      delayMinutes: decision.value.appointment.delayMinutes,
      expectedArrivalTime: decision.value.appointment.expectedArrivalTime,
    });
    if (!updated.ok) return updated;

    const state = this.repositories.appointments.saveInternalState(
      decision.value.internalState,
    );
    if (!state.ok) return state;

    return ok({
      ...decision.value,
      appointment: updated.value,
      internalState: state.value,
    });
  }
}
