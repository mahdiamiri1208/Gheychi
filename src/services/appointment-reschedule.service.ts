import {
  rescheduleAppointment,
  type RescheduleDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import { loadAppointment } from "./appointment-state";
import { AvailabilityService } from "./availability.service";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface RescheduleAppointmentInput {
  appointmentId: string;
  customerId: string;
  date: string;
  time: string;
}

export class AppointmentRescheduleService {
  private readonly availability: AvailabilityService;

  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {
    this.availability = new AvailabilityService(repositories, now);
  }

  reschedule(input: RescheduleAppointmentInput): Result<RescheduleDecision> {
    const record = loadAppointment(this.repositories, input.appointmentId);
    if (!record.ok) return record;
    if (record.value.appointment.customerId !== input.customerId)
      return err("ACCESS_DENIED");

    const decision = rescheduleAppointment({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      request: {
        appointmentId: input.appointmentId,
        barberId: record.value.appointment.barberId,
        serviceId: record.value.appointment.serviceId,
        date: input.date,
        time: input.time,
      },
      now: this.now(),
    });
    if (!decision.ok) return decision;

    const available = this.availability.assertSlotAvailable({
      barberId: record.value.appointment.barberId,
      date: input.date,
      time: input.time,
      durationMinutes: record.value.appointment.durationMinutes,
      excludeAppointmentId: input.appointmentId,
    });
    if (!available.ok) return available;

    const updated = this.repositories.appointments.update(input.appointmentId, {
      date: decision.value.appointment.date,
      time: decision.value.appointment.time,
      endTime: decision.value.appointment.endTime,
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
