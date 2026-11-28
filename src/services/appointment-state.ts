import { policy } from "@/config/policy";
import { err, ok, type Result } from "@/domain/result";
import {
  BookingSource,
  type Appointment,
  type AppointmentInternalState,
} from "@/domain/types";
import type { ServiceRepositoryBundle } from "./repository-bundle";

export interface AppointmentRecord {
  appointment: Appointment;
  internalState: AppointmentInternalState;
}

export function createAppointmentInternalState(
  appointment: Appointment,
): AppointmentInternalState {
  const customerBooking =
    appointment.bookingSource === BookingSource.CUSTOMER &&
    appointment.customerId !== null;
  const ratingEligible = customerBooking && appointment.customerAccepted;

  return {
    appointmentId: appointment.id,
    rescheduleAvailable: customerBooking,
    rescheduleAllowanceRemaining: customerBooking
      ? policy.RESCHEDULE_ALLOWANCE
      : 0,
    barberDelayRemedyAvailable: false,
    maximumAnnouncedDelay: 0,
    customerRatingEligible: ratingEligible,
    barberRatingEligible: ratingEligible,
    noShowDeadline: null,
    existingCustomerRating: null,
    existingBarberRating: null,
    noShowPenaltyApplied: false,
    delayHistory: [],
    claimedGuest: false,
    confirmationCode: null,
    confirmationExpiresAt: null,
    confirmationAttempts: 0,
  };
}

export function loadAppointment(
  repositories: ServiceRepositoryBundle,
  appointmentId: string,
  barberId?: string,
): Result<AppointmentRecord> {
  const appointmentResult = repositories.appointments.getById(
    appointmentId,
    barberId,
  );
  if (!appointmentResult.ok) return appointmentResult;
  if (!appointmentResult.value) return err("NOT_FOUND");

  const stateResult = repositories.appointments.getInternalState(appointmentId);
  if (!stateResult.ok) return stateResult;
  if (!stateResult.value) return err("NOT_FOUND");
  if (stateResult.value.appointmentId !== appointmentResult.value.id)
    return err("INVALID_INPUT");

  return ok({
    appointment: appointmentResult.value,
    internalState: stateResult.value,
  });
}
