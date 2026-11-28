import type { Result } from "../domain/result";
import {
  type ApplicationStatus,
  type Appointment,
  type AppointmentClaim,
  type AppointmentInternalState,
  type AppointmentRating,
  type AvailabilityDay,
  type Barber,
  type BarberApplication,
  type BlockedTime,
  type ClaimStatus,
  type Customer,
  type HistoricalConfirmation,
  type NoShowReport,
  type NoShowReviewStatus,
  type OtpChallenge,
  type RaterType,
  type Service,
  type User,
  type WeekDay,
  type WeeklySchedule,
} from "../domain/types";

export interface AuthRepository {
  findByPhone(phone: string): Result<User | null>;
  findById(userId: string): Result<User | null>;
  getOtpChallenge(phone: string): Result<OtpChallenge | null>;
  listOtpChallenges(): Result<OtpChallenge[]>;
  putOtpChallenge(challenge: OtpChallenge): Result<OtpChallenge>;
  deleteOtpChallenge(phone: string): Result<boolean>;
}

export interface CustomerProfileRepository {
  list(): Result<Customer[]>;
  getById(customerId: string): Result<Customer | null>;
  getByUserId(userId: string): Result<Customer | null>;
  create(customer: Customer): Result<Customer>;
  updateName(customerId: string, name: string): Result<Customer>;
}

export interface BarberRepository {
  list(): Result<Barber[]>;
  getById(barberId: string): Result<Barber | null>;
  getByUserId(userId: string): Result<Barber | null>;
  create(barber: Barber): Result<Barber>;
  updateDefaults(
    barberId: string,
    patch: Partial<Pick<Barber, "workStartTime" | "workEndTime" | "slug">>,
  ): Result<Barber>;
}

export interface AppointmentRepository {
  list(): Result<Appointment[]>;
  getById(appointmentId: string, barberId?: string): Result<Appointment | null>;
  listByCustomerId(customerId: string): Result<Appointment[]>;
  listByBarberId(barberId: string): Result<Appointment[]>;
  create(appointment: Appointment): Result<Appointment>;
  update(
    appointmentId: string,
    patch: Partial<Omit<Appointment, "id">>,
    barberId?: string,
  ): Result<Appointment>;
  getInternalState(
    appointmentId: string,
  ): Result<AppointmentInternalState | null>;
  listInternalStates(): Result<AppointmentInternalState[]>;
  saveInternalState(
    state: AppointmentInternalState,
  ): Result<AppointmentInternalState>;
}

export interface AvailabilityReadRepository {
  getDay(
    barberId: string,
    date: string,
    durationMinutes: number,
    now: string,
  ): Result<AvailabilityDay>;
}

export interface ApplicationRepository {
  list(): Result<BarberApplication[]>;
  getById(applicationId: string): Result<BarberApplication | null>;
  listByUserId(userId: string): Result<BarberApplication[]>;
  listByStatus(status: ApplicationStatus): Result<BarberApplication[]>;
  create(application: BarberApplication): Result<BarberApplication>;
  review(
    applicationId: string,
    review: Pick<BarberApplication, "status"> &
      Pick<BarberApplication, "reviewedAt" | "reviewNote">,
  ): Result<BarberApplication>;
}

export interface ServiceRepository {
  list(): Result<Service[]>;
  getById(serviceId: string, barberId?: string): Result<Service | null>;
  listByBarberId(barberId: string): Result<Service[]>;
  create(service: Service): Result<Service>;
  update(
    serviceId: string,
    patch: Partial<Pick<Service, "name" | "durationMinutes" | "price">>,
    barberId?: string,
  ): Result<Service>;
  delete(serviceId: string, barberId?: string): Result<boolean>;
}

export interface ScheduleRepository {
  listByBarberId(barberId: string): Result<WeeklySchedule[]>;
  getForDay(barberId: string, day: WeekDay): Result<WeeklySchedule | null>;
  replaceForBarber(
    barberId: string,
    schedule: WeeklySchedule[],
  ): Result<WeeklySchedule[]>;
  updateDay(
    barberId: string,
    day: WeekDay,
    schedule: WeeklySchedule,
  ): Result<WeeklySchedule>;
}

export interface BlockedTimeRepository {
  list(): Result<BlockedTime[]>;
  getById(blockedTimeId: string, barberId?: string): Result<BlockedTime | null>;
  listByBarberId(barberId: string): Result<BlockedTime[]>;
  listByBarberAndDate(barberId: string, date: string): Result<BlockedTime[]>;
  create(blockedTime: BlockedTime): Result<BlockedTime>;
  update(
    blockedTimeId: string,
    patch: Partial<Omit<BlockedTime, "id" | "barberId">>,
    barberId?: string,
  ): Result<BlockedTime>;
  delete(blockedTimeId: string, barberId?: string): Result<boolean>;
}

export interface ClaimRepository {
  list(): Result<AppointmentClaim[]>;
  get(appointmentId: string, userId: string): Result<AppointmentClaim | null>;
  listByUserId(userId: string): Result<AppointmentClaim[]>;
  listByStatus(status: ClaimStatus): Result<AppointmentClaim[]>;
  put(claim: AppointmentClaim): Result<AppointmentClaim>;
}

export interface RatingRepository {
  list(): Result<AppointmentRating[]>;
  get(
    appointmentId: string,
    raterType: RaterType,
  ): Result<AppointmentRating | null>;
  listByAppointmentId(appointmentId: string): Result<AppointmentRating[]>;
  create(rating: AppointmentRating): Result<AppointmentRating>;
}

export interface NoShowReviewRepository {
  list(): Result<NoShowReport[]>;
  getById(reportId: string): Result<NoShowReport | null>;
  getByAppointmentId(appointmentId: string): Result<NoShowReport | null>;
  listByBarberId(barberId: string): Result<NoShowReport[]>;
  listByStatus(status: NoShowReviewStatus): Result<NoShowReport[]>;
  create(report: NoShowReport): Result<NoShowReport>;
  updateReview(
    reportId: string,
    review: Pick<NoShowReport, "status" | "respondedAt">,
  ): Result<NoShowReport>;
}

export interface HistoricalConfirmationRepository {
  getByAppointmentId(
    appointmentId: string,
  ): Result<HistoricalConfirmation | null>;
  put(confirmation: HistoricalConfirmation): Result<HistoricalConfirmation>;
}

export type PublicBarber = Omit<Barber, "phone">;

export interface PublicSeedRepository {
  listBarbers(): readonly PublicBarber[];
  getBarberById(barberId: string): PublicBarber | null;
  listServices(barberId?: string): readonly Service[];
  getServiceById(serviceId: string): Service | null;
  listSchedules(barberId: string): readonly WeeklySchedule[];
}
