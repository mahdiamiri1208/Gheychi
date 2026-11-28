import { transitionAppointment } from "@/domain/policies";
import type { Result } from "@/domain/result";
import {
  AppointmentStatus,
  type Appointment,
  type HistoricalConfirmation,
} from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export type AppointmentLifecycleTarget = Extract<
  AppointmentStatus,
  "ARRIVED" | "COMPLETED"
>;

export interface AppointmentTransitionInput {
  appointmentId: string;
  targetStatus: AppointmentLifecycleTarget;
  barberId?: string;
  historicalConfirmation?: HistoricalConfirmation | null;
}

export class AppointmentLifecycleService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  transition(input: AppointmentTransitionInput): Result<Appointment> {
    const record = loadAppointment(
      this.repositories,
      input.appointmentId,
      input.barberId,
    );
    if (!record.ok) return record;

    const transitioned = transitionAppointment({
      appointment: record.value.appointment,
      targetStatus: input.targetStatus,
      historicalConfirmation: input.historicalConfirmation,
      now: this.now(),
    });
    if (!transitioned.ok) return transitioned;

    const updated = this.repositories.appointments.update(
      input.appointmentId,
      {
        status: transitioned.value.status,
      },
      input.barberId,
    );
    return updated;
  }

  markArrived(
    appointmentId: string,
    historicalConfirmation?: HistoricalConfirmation | null,
    barberId?: string,
  ): Result<Appointment> {
    return this.transition({
      appointmentId,
      targetStatus: AppointmentStatus.ARRIVED,
      barberId,
      historicalConfirmation,
    });
  }

  complete(appointmentId: string, barberId?: string): Result<Appointment> {
    return this.transition({
      appointmentId,
      targetStatus: AppointmentStatus.COMPLETED,
      barberId,
    });
  }
}
