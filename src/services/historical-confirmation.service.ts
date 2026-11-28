import {
  getHistoricalConfirmationStatus,
  incrementConfirmationAttempts,
  rejectHistoricalConfirmation,
  verifyHistoricalConfirmation,
  type ConfirmationDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import {
  ConfirmationStatus,
  type Appointment,
  type AppointmentInternalState,
  type HistoricalConfirmation,
} from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface HistoricalConfirmationState {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  confirmation: HistoricalConfirmation | null;
  status: Appointment["confirmationStatus"];
}

export class HistoricalConfirmationService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  getState(appointmentId: string): Result<HistoricalConfirmationState> {
    const record = loadAppointment(this.repositories, appointmentId);
    if (!record.ok) return record;

    const confirmationResult =
      this.repositories.historicalConfirmations.getByAppointmentId(
        appointmentId,
      );
    if (!confirmationResult.ok) return confirmationResult;
    const confirmation = confirmationResult.value;
    const statusResult = getHistoricalConfirmationStatus(
      record.value.appointment.confirmationStatus,
      confirmation,
      this.now(),
    );
    if (!statusResult.ok) return statusResult;

    if (
      statusResult.value === ConfirmationStatus.EXPIRED &&
      record.value.appointment.confirmationStatus === ConfirmationStatus.PENDING
    ) {
      const updated = this.repositories.appointments.update(appointmentId, {
        confirmationStatus: ConfirmationStatus.EXPIRED,
        status: "CANCELLED",
        cancellationReason: "OTHER",
      });
      if (!updated.ok) return updated;
      return ok({
        appointment: updated.value,
        internalState: record.value.internalState,
        confirmation,
        status: ConfirmationStatus.EXPIRED,
      });
    }

    return ok({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      confirmation,
      status: statusResult.value,
    });
  }

  verify(appointmentId: string, code: string): Result<ConfirmationDecision> {
    const state = this.getState(appointmentId);
    if (!state.ok) return state;
    if (state.value.status !== ConfirmationStatus.PENDING)
      return err("CONFIRMATION_NOT_PENDING");
    if (!state.value.confirmation) return err("CONFIRMATION_NOT_PENDING");

    const decision = verifyHistoricalConfirmation({
      appointment: state.value.appointment,
      internalState: state.value.internalState,
      historicalConfirmation: state.value.confirmation,
      code,
      now: this.now(),
    });
    if (!decision.ok) {
      if (decision.error === "CONFIRMATION_INVALID_CODE") {
        const incremented = incrementConfirmationAttempts(
          state.value.confirmation,
        );
        const saved =
          this.repositories.historicalConfirmations.put(incremented);
        if (!saved.ok) return saved;
        const internalState = this.repositories.appointments.saveInternalState({
          ...state.value.internalState,
          confirmationAttempts: incremented.attempts,
        });
        if (!internalState.ok) return internalState;
      }
      return decision;
    }

    const appointment = this.repositories.appointments.update(appointmentId, {
      confirmationStatus: ConfirmationStatus.CONFIRMED,
    });
    if (!appointment.ok) return appointment;
    const internalState = this.repositories.appointments.saveInternalState(
      decision.value.internalState,
    );
    if (!internalState.ok) return internalState;

    return ok({
      ...decision.value,
      appointment: appointment.value,
      internalState: internalState.value,
      historicalConfirmation: state.value.confirmation,
    });
  }

  reject(appointmentId: string, customerUserId: string): Result<Appointment> {
    const record = loadAppointment(this.repositories, appointmentId);
    if (!record.ok) return record;

    const customer = this.repositories.customers.getByUserId(customerUserId);
    if (!customer.ok) return customer;
    if (
      !customer.value ||
      record.value.appointment.customerId !== customer.value.id
    )
      return err("ACCESS_DENIED");

    const confirmationResult =
      this.repositories.historicalConfirmations.getByAppointmentId(
        appointmentId,
      );
    if (!confirmationResult.ok) return confirmationResult;
    const status = rejectHistoricalConfirmation(
      record.value.appointment.confirmationStatus,
      confirmationResult.value,
      this.now(),
    );
    if (!status.ok) return status;

    return this.repositories.appointments.update(appointmentId, {
      status: "CANCELLED",
      confirmationStatus: status.value,
      cancellationReason: "OTHER",
    });
  }
}
