import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  AppointmentRating,
  Barber,
  Customer,
  RaterType,
  User,
} from "@/domain/types";
import { RaterType as RaterTypes, Role } from "@/domain/types";
import { isValidNow } from "./shared";

export interface SubmitRatingInput {
  appointment: Appointment;
  internalState: AppointmentInternalState;
  raterType: RaterType;
  rating: number;
  rater: User;
  customerUser: User | null;
  customer: Customer | null;
  barber: Barber | null;
  existingRatings: readonly AppointmentRating[];
  now: Date;
}

export interface RatingDecision {
  rating: AppointmentRating;
  internalState: AppointmentInternalState;
}

export type RatingEligibilityInput = Omit<SubmitRatingInput, "rating">;

export function getRatingEligibility(
  input: RatingEligibilityInput,
): Result<void, DomainErrorCode> {
  if (!isValidNow(input.now)) return err("INVALID_INPUT");
  if (input.internalState.appointmentId !== input.appointment.id)
    return err("RATING_NOT_ELIGIBLE");
  if (
    input.appointment.status !== "COMPLETED" ||
    !input.appointment.customerAccepted
  ) {
    return err("RATING_NOT_ELIGIBLE");
  }

  const duplicate =
    input.existingRatings.some(
      (existing) =>
        existing.appointmentId === input.appointment.id &&
        existing.raterType === input.raterType,
    ) ||
    (input.raterType === RaterTypes.CUSTOMER
      ? input.internalState.existingCustomerRating !== null
      : input.internalState.existingBarberRating !== null);
  if (duplicate) return err("DUPLICATE_RATING");

  if (input.raterType === RaterTypes.CUSTOMER) {
    const eligible =
      input.internalState.customerRatingEligible &&
      input.rater.phoneVerified &&
      input.rater.roles.includes(Role.CUSTOMER) &&
      input.customer !== null &&
      input.customerUser !== null &&
      input.customer.userId === input.rater.id &&
      input.customerUser.id === input.rater.id &&
      input.customerUser.phoneVerified &&
      input.appointment.customerId === input.customer.id;
    if (!eligible) return err("RATING_NOT_ELIGIBLE");
  } else if (input.raterType === RaterTypes.BARBER) {
    const eligible =
      input.internalState.barberRatingEligible &&
      input.rater.phoneVerified &&
      input.rater.roles.includes(Role.BARBER) &&
      input.barber !== null &&
      input.barber.userId === input.rater.id &&
      input.appointment.barberId === input.barber.id &&
      input.appointment.customerId !== null &&
      input.customer !== null &&
      input.appointment.customerId === input.customer.id &&
      input.customerUser !== null &&
      input.customerUser.id === input.customer.userId &&
      input.customerUser.phoneVerified;
    if (!eligible) return err("RATING_NOT_ELIGIBLE");
  } else {
    return err("ACCESS_DENIED");
  }

  return ok(undefined);
}

export function submitAppointmentRating(
  input: SubmitRatingInput,
): Result<RatingDecision, DomainErrorCode> {
  if (
    !Number.isInteger(input.rating) ||
    input.rating < policy.MIN_RATING ||
    input.rating > policy.MAX_RATING
  ) {
    return err("INVALID_RATING");
  }

  const eligibility = getRatingEligibility(input);
  if (!eligibility.ok) return eligibility;

  const rating: AppointmentRating = {
    appointmentId: input.appointment.id,
    raterType: input.raterType,
    rating: input.rating,
    createdAt: input.now.toISOString(),
  };
  const internalState: AppointmentInternalState = {
    ...input.internalState,
    customerRatingEligible:
      input.raterType === RaterTypes.CUSTOMER
        ? false
        : input.internalState.customerRatingEligible,
    barberRatingEligible:
      input.raterType === RaterTypes.BARBER
        ? false
        : input.internalState.barberRatingEligible,
    existingCustomerRating:
      input.raterType === RaterTypes.CUSTOMER
        ? input.rating
        : input.internalState.existingCustomerRating,
    existingBarberRating:
      input.raterType === RaterTypes.BARBER
        ? input.rating
        : input.internalState.existingBarberRating,
  };

  return ok({ rating, internalState });
}
