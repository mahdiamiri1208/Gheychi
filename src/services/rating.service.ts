import {
  submitAppointmentRating,
  type RatingDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type { AppointmentRating, RaterType } from "@/domain/types";
import { loadAppointment } from "./appointment-state";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface SubmitRatingInput {
  appointmentId: string;
  raterId: string;
  raterType: RaterType;
  rating: number;
}

export class RatingService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<AppointmentRating[]> {
    return this.repositories.ratings.list();
  }

  get(
    appointmentId: string,
    raterType: RaterType,
  ): Result<AppointmentRating | null> {
    return this.repositories.ratings.get(appointmentId, raterType);
  }

  listByAppointmentId(appointmentId: string): Result<AppointmentRating[]> {
    return this.repositories.ratings.listByAppointmentId(appointmentId);
  }

  submit(input: SubmitRatingInput): Result<RatingDecision> {
    const record = loadAppointment(this.repositories, input.appointmentId);
    if (!record.ok) return record;

    const rater = this.repositories.auth.findById(input.raterId);
    if (!rater.ok) return rater;
    if (!rater.value) return err("NOT_FOUND");

    const customerResult = record.value.appointment.customerId
      ? this.repositories.customers.getById(record.value.appointment.customerId)
      : ok(null);
    if (!customerResult.ok) return customerResult;

    const customerUserResult = customerResult.value
      ? this.repositories.auth.findById(customerResult.value.userId)
      : ok(null);
    if (!customerUserResult.ok) return customerUserResult;

    const barber = this.repositories.barbers.getById(
      record.value.appointment.barberId,
    );
    if (!barber.ok) return barber;

    const existingRatings = this.repositories.ratings.listByAppointmentId(
      input.appointmentId,
    );
    if (!existingRatings.ok) return existingRatings;

    const decision = submitAppointmentRating({
      appointment: record.value.appointment,
      internalState: record.value.internalState,
      raterType: input.raterType,
      rating: input.rating,
      rater: rater.value,
      customerUser: customerUserResult.value,
      customer: customerResult.value,
      barber: barber.value,
      existingRatings: existingRatings.value,
      now: this.now(),
    });
    if (!decision.ok) return decision;

    const state = this.repositories.appointments.saveInternalState(
      decision.value.internalState,
    );
    if (!state.ok) return state;

    const rating = this.repositories.ratings.create(decision.value.rating);
    if (!rating.ok) {
      this.repositories.appointments.saveInternalState(
        record.value.internalState,
      );
      return rating;
    }

    return ok({
      rating: rating.value,
      internalState: state.value,
    });
  }
}
