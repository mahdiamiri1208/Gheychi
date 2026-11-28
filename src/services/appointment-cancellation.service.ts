import { cancelAppointment, type CancellationActor } from "@/domain/policies";
import { err, type Result } from "@/domain/result";
import type { Appointment } from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export type CancelAppointmentInput =
  | {
      appointmentId: string;
      actor: Extract<CancellationActor, "CUSTOMER">;
      customerId: string;
      reason?: string | null;
    }
  | {
      appointmentId: string;
      actor: Extract<CancellationActor, "BARBER">;
      barberId: string;
      reason: string;
    };

export class AppointmentCancellationService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  cancel(input: CancelAppointmentInput): Result<Appointment> {
    const record = loadAppointment(
      this.repositories,
      input.appointmentId,
      input.actor === "BARBER" ? input.barberId : undefined,
    );
    if (!record.ok) return record;

    if (
      input.actor === "CUSTOMER" &&
      record.value.appointment.customerId !== input.customerId
    ) {
      return err("ACCESS_DENIED");
    }
    if (
      input.actor === "BARBER" &&
      record.value.appointment.barberId !== input.barberId
    ) {
      return err("ACCESS_DENIED");
    }

    const decision = cancelAppointment({
      appointment: record.value.appointment,
      actor: input.actor,
      reason: input.reason,
      barberDelayRemedyAvailable:
        record.value.internalState.barberDelayRemedyAvailable,
      now: this.now(),
    });
    if (!decision.ok) return decision;

    return this.repositories.appointments.update(
      input.appointmentId,
      {
        status: decision.value.appointment.status,
        cancellationReason: decision.value.classification,
        cancellationNote: decision.value.appointment.cancellationNote,
      },
      input.actor === "BARBER" ? input.barberId : undefined,
    );
  }
}
