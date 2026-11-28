import {
  getRatingEligibility,
  submitAppointmentRating,
  type RatingDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type {
  AppointmentRating,
  Barber,
  Customer,
  RaterType,
  User,
} from "@/domain/types";
import { loadAppointment, type AppointmentRecord } from "./appointment-state";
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

interface RatingContext {
  record: AppointmentRecord;
  rater: User;
  customer: Customer | null;
  customerUser: User | null;
  barber: Barber | null;
  existingRatings: AppointmentRating[];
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

  eligibility(input: Omit<SubmitRatingInput, "rating">): Result<void> {
    const context = this.loadContext(input);
    if (!context.ok) return context;

    const ownership = this.verifyOwnership(input, context.value);
    if (!ownership.ok) return ownership;

    return getRatingEligibility({
      appointment: context.value.record.appointment,
      internalState: context.value.record.internalState,
      raterType: input.raterType,
      rater: context.value.rater,
      customerUser: context.value.customerUser,
      customer: context.value.customer,
      barber: context.value.barber,
      existingRatings: context.value.existingRatings,
      now: this.now(),
    });
  }

  submit(input: SubmitRatingInput): Result<RatingDecision> {
    const context = this.loadContext(input);
    if (!context.ok) return context;

    const ownership = this.verifyOwnership(input, context.value);
    if (!ownership.ok) return ownership;

    const decision = submitAppointmentRating({
      appointment: context.value.record.appointment,
      internalState: context.value.record.internalState,
      raterType: input.raterType,
      rating: input.rating,
      rater: context.value.rater,
      customerUser: context.value.customerUser,
      customer: context.value.customer,
      barber: context.value.barber,
      existingRatings: context.value.existingRatings,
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
        context.value.record.internalState,
      );
      return rating;
    }

    return ok({
      rating: rating.value,
      internalState: state.value,
    });
  }

  private loadContext(
    input: Omit<SubmitRatingInput, "rating">,
  ): Result<RatingContext> {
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

    return ok({
      record: record.value,
      rater: rater.value,
      customer: customerResult.value,
      customerUser: customerUserResult.value,
      barber: barber.value,
      existingRatings: existingRatings.value,
    });
  }

  private verifyOwnership(
    input: Omit<SubmitRatingInput, "rating">,
    context: RatingContext,
  ): Result<void> {
    if (input.raterType === "CUSTOMER") {
      if (
        !context.customer ||
        context.customer.userId !== input.raterId ||
        context.record.appointment.customerId !== context.customer.id
      ) {
        return err("ACCESS_DENIED");
      }
      return ok(undefined);
    }

    if (input.raterType === "BARBER") {
      if (
        !context.barber ||
        context.barber.userId !== input.raterId ||
        context.record.appointment.barberId !== context.barber.id
      ) {
        return err("ACCESS_DENIED");
      }
      return ok(undefined);
    }

    return err("ACCESS_DENIED");
  }
}
