import { DEMO_NOW } from "../config/app";
import { policy } from "../config/policy";
import { err, ok, type Result } from "../domain/result";
import {
  AppointmentStatus,
  ConfirmationStatus,
  type Appointment,
  type AppointmentClaim,
  type AppointmentInternalState,
  type AppointmentRating,
  type AvailabilityDay,
  type Barber,
  type BarberApplication,
  type BlockedTime,
  type Customer,
  type DemoDatabase,
  type NoShowReport,
  type OtpChallenge,
  type Service,
  type User,
  type WeeklySchedule,
} from "../domain/types";
import { WEEK_DAYS, WEEK_DAY_COUNT, isWeekDay } from "../domain/weekday";
import { createSeedDatabase } from "../mocks/seed";
import { weekDayIndex } from "../utils/jalali";
import {
  minutesToTime,
  rangesOverlap,
  tehranDateTime,
  timeToMinutes,
} from "../utils/time";
import {
  createRepositoryAdapter,
  type DemoDatabaseAdapter,
  type DemoDatabaseAdapterOptions,
} from "./adapter";
import type {
  ApplicationRepository,
  AppointmentRepository,
  AuthRepository,
  AvailabilityReadRepository,
  BarberRepository,
  BlockedTimeRepository,
  ClaimRepository,
  CustomerProfileRepository,
  NoShowReviewRepository,
  RatingRepository,
  ScheduleRepository,
  ServiceRepository,
} from "./interfaces";
import { getWeeklySchedules } from "./schedule-access";

function cloned<T>(value: T): T {
  return structuredClone(value);
}

function isActiveReservation(appointment: Appointment): boolean {
  if (
    appointment.status !== AppointmentStatus.BOOKED &&
    appointment.status !== AppointmentStatus.ARRIVED
  ) {
    return false;
  }
  return (
    appointment.confirmationStatus !== ConfirmationStatus.EXPIRED &&
    appointment.confirmationStatus !== ConfirmationStatus.REJECTED
  );
}

abstract class MockRepositoryBase {
  protected constructor(protected readonly adapter: DemoDatabaseAdapter) {}

  protected read<T>(value: T): Result<T> {
    return ok(cloned(value));
  }
}

export class MockAuthRepository
  extends MockRepositoryBase
  implements AuthRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  findByPhone(phone: string): Result<User | null> {
    const user =
      this.adapter
        .getSnapshot()
        .users.find((candidate) => candidate.phone === phone) ?? null;
    return this.read(user);
  }

  findById(userId: string): Result<User | null> {
    const user =
      this.adapter
        .getSnapshot()
        .users.find((candidate) => candidate.id === userId) ?? null;
    return this.read(user);
  }

  getOtpChallenge(phone: string): Result<OtpChallenge | null> {
    const challenge =
      this.adapter
        .getSnapshot()
        .otpChallenges.find((candidate) => candidate.phone === phone) ?? null;
    return this.read(challenge);
  }

  listOtpChallenges(): Result<OtpChallenge[]> {
    return this.read(this.adapter.getSnapshot().otpChallenges);
  }

  putOtpChallenge(challenge: OtpChallenge): Result<OtpChallenge> {
    const nextChallenge = cloned(challenge);
    this.adapter.update((database) => {
      const index = database.otpChallenges.findIndex(
        (candidate) => candidate.phone === challenge.phone,
      );
      if (index >= 0) database.otpChallenges[index] = cloned(nextChallenge);
      else database.otpChallenges.push(cloned(nextChallenge));
    });
    return this.read(nextChallenge);
  }

  deleteOtpChallenge(phone: string): Result<boolean> {
    let deleted = false;
    this.adapter.update((database) => {
      const index = database.otpChallenges.findIndex(
        (candidate) => candidate.phone === phone,
      );
      if (index < 0) return;
      database.otpChallenges.splice(index, 1);
      deleted = true;
    });
    return ok(deleted);
  }
}

export class MockCustomerProfileRepository
  extends MockRepositoryBase
  implements CustomerProfileRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<Customer[]> {
    return this.read(this.adapter.getSnapshot().customers);
  }

  getById(customerId: string): Result<Customer | null> {
    const customer =
      this.adapter
        .getSnapshot()
        .customers.find((candidate) => candidate.id === customerId) ?? null;
    return this.read(customer);
  }

  getByUserId(userId: string): Result<Customer | null> {
    const customer =
      this.adapter
        .getSnapshot()
        .customers.find((candidate) => candidate.userId === userId) ?? null;
    return this.read(customer);
  }

  create(customer: Customer): Result<Customer> {
    const database = this.adapter.getSnapshot();
    if (database.customers.some((candidate) => candidate.id === customer.id))
      return err("INVALID_INPUT");
    const nextCustomer = cloned(customer);
    this.adapter.update((draft) => {
      draft.customers.push(cloned(nextCustomer));
    });
    return this.read(nextCustomer);
  }

  updateName(customerId: string, name: string): Result<Customer> {
    let updated: Customer | null = null;
    this.adapter.update((database) => {
      const customer = database.customers.find(
        (candidate) => candidate.id === customerId,
      );
      if (!customer) return;
      customer.name = name;
      updated = cloned(customer);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }
}

export class MockBarberRepository
  extends MockRepositoryBase
  implements BarberRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<Barber[]> {
    return this.read(this.adapter.getSnapshot().barbers);
  }

  getById(barberId: string): Result<Barber | null> {
    const barber =
      this.adapter
        .getSnapshot()
        .barbers.find((candidate) => candidate.id === barberId) ?? null;
    return this.read(barber);
  }

  getByUserId(userId: string): Result<Barber | null> {
    const barber =
      this.adapter
        .getSnapshot()
        .barbers.find((candidate) => candidate.userId === userId) ?? null;
    return this.read(barber);
  }

  create(barber: Barber): Result<Barber> {
    const database = this.adapter.getSnapshot();
    if (database.barbers.some((candidate) => candidate.id === barber.id))
      return err("INVALID_INPUT");
    const nextBarber = cloned(barber);
    this.adapter.update((draft) => {
      draft.barbers.push(cloned(nextBarber));
    });
    return this.read(nextBarber);
  }

  updateDefaults(
    barberId: string,
    patch: Partial<Pick<Barber, "workStartTime" | "workEndTime" | "slug">>,
  ): Result<Barber> {
    let updated: Barber | null = null;
    this.adapter.update((database) => {
      const barber = database.barbers.find(
        (candidate) => candidate.id === barberId,
      );
      if (!barber) return;
      Object.assign(barber, cloned(patch));
      updated = cloned(barber);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }
}

export class MockAppointmentRepository
  extends MockRepositoryBase
  implements AppointmentRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<Appointment[]> {
    return this.read(this.adapter.getSnapshot().appointments);
  }

  getById(appointmentId: string): Result<Appointment | null> {
    const appointment =
      this.adapter
        .getSnapshot()
        .appointments.find((candidate) => candidate.id === appointmentId) ??
      null;
    return this.read(appointment);
  }

  listByCustomerId(customerId: string): Result<Appointment[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .appointments.filter(
          (appointment) => appointment.customerId === customerId,
        ),
    );
  }

  listByBarberId(barberId: string): Result<Appointment[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .appointments.filter(
          (appointment) => appointment.barberId === barberId,
        ),
    );
  }

  create(appointment: Appointment): Result<Appointment> {
    const database = this.adapter.getSnapshot();
    if (
      database.appointments.some((candidate) => candidate.id === appointment.id)
    )
      return err("INVALID_INPUT");
    const nextAppointment = cloned(appointment);
    this.adapter.update((draft) => {
      draft.appointments.push(cloned(nextAppointment));
    });
    return this.read(nextAppointment);
  }

  update(
    appointmentId: string,
    patch: Partial<Omit<Appointment, "id">>,
  ): Result<Appointment> {
    let updated: Appointment | null = null;
    this.adapter.update((database) => {
      const appointment = database.appointments.find(
        (candidate) => candidate.id === appointmentId,
      );
      if (!appointment) return;
      Object.assign(appointment, cloned(patch));
      updated = cloned(appointment);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }

  getInternalState(
    appointmentId: string,
  ): Result<AppointmentInternalState | null> {
    const state =
      this.adapter
        .getSnapshot()
        .appointmentInternalStates.find(
          (candidate) => candidate.appointmentId === appointmentId,
        ) ?? null;
    return this.read(state);
  }

  listInternalStates(): Result<AppointmentInternalState[]> {
    return this.read(this.adapter.getSnapshot().appointmentInternalStates);
  }

  saveInternalState(
    state: AppointmentInternalState,
  ): Result<AppointmentInternalState> {
    const nextState = cloned(state);
    this.adapter.update((database) => {
      const index = database.appointmentInternalStates.findIndex(
        (candidate) => candidate.appointmentId === state.appointmentId,
      );
      if (index >= 0)
        database.appointmentInternalStates[index] = cloned(nextState);
      else database.appointmentInternalStates.push(cloned(nextState));
    });
    return this.read(nextState);
  }
}

export class MockAvailabilityReadRepository
  extends MockRepositoryBase
  implements AvailabilityReadRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  getDay(
    barberId: string,
    date: string,
    durationMinutes: number,
    now: string = DEMO_NOW,
  ): Result<AvailabilityDay> {
    const database = this.adapter.getSnapshot();
    if (!database.barbers.some((barber) => barber.id === barberId))
      return err("NOT_FOUND");
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0)
      return err("SERVICE_INVALID");
    const nowInstant = new Date(now);
    if (Number.isNaN(nowInstant.getTime())) return err("INVALID_INPUT");

    const weeklySchedule = getWeeklySchedules(database, barberId);
    const schedule = weeklySchedule?.find(
      (candidate) => candidate.day === weekDayIndex(date),
    );
    if (!weeklySchedule || !schedule) return err("SCHEDULE_INVALID");
    if (!schedule.active) return this.read({ date, closed: true, slots: [] });

    const activeAppointments = database.appointments.filter(
      (appointment) =>
        appointment.barberId === barberId &&
        appointment.date === date &&
        isActiveReservation(appointment),
    );
    const blockedTimes = database.blockedTimes.filter(
      (blockedTime) =>
        blockedTime.barberId === barberId && blockedTime.date === date,
    );
    const workStart = timeToMinutes(schedule.startTime);
    const workEnd = timeToMinutes(schedule.endTime);
    const firstSlot =
      Math.ceil(workStart / policy.SLOT_MINUTES) * policy.SLOT_MINUTES;
    const slots: AvailabilityDay["slots"] = [];

    for (
      let start = firstSlot;
      start + durationMinutes <= workEnd;
      start += policy.SLOT_MINUTES
    ) {
      const startTime = minutesToTime(start);
      const endTime = minutesToTime(start + durationMinutes);
      if (tehranDateTime(date, startTime).getTime() < nowInstant.getTime())
        continue;
      const overlapsAppointment = activeAppointments.some((appointment) =>
        rangesOverlap(
          startTime,
          endTime,
          appointment.time,
          appointment.endTime,
        ),
      );
      const overlapsBlockedTime = blockedTimes.some((blockedTime) =>
        rangesOverlap(
          startTime,
          endTime,
          blockedTime.startTime,
          blockedTime.endTime,
        ),
      );
      if (!overlapsAppointment && !overlapsBlockedTime)
        slots.push({ startTime, endTime });
    }

    return this.read({ date, closed: false, slots });
  }
}

export class MockApplicationRepository
  extends MockRepositoryBase
  implements ApplicationRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<BarberApplication[]> {
    return this.read(this.adapter.getSnapshot().applications);
  }

  getById(applicationId: string): Result<BarberApplication | null> {
    const application =
      this.adapter
        .getSnapshot()
        .applications.find((candidate) => candidate.id === applicationId) ??
      null;
    return this.read(application);
  }

  listByUserId(userId: string): Result<BarberApplication[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .applications.filter((application) => application.userId === userId),
    );
  }

  listByStatus(
    status: BarberApplication["status"],
  ): Result<BarberApplication[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .applications.filter((application) => application.status === status),
    );
  }

  create(application: BarberApplication): Result<BarberApplication> {
    const database = this.adapter.getSnapshot();
    if (
      database.applications.some((candidate) => candidate.id === application.id)
    )
      return err("INVALID_INPUT");
    const nextApplication = cloned(application);
    this.adapter.update((draft) => {
      draft.applications.push(cloned(nextApplication));
    });
    return this.read(nextApplication);
  }

  review(
    applicationId: string,
    review: Pick<BarberApplication, "status"> &
      Pick<BarberApplication, "reviewedAt" | "reviewNote">,
  ): Result<BarberApplication> {
    let updated: BarberApplication | null = null;
    this.adapter.update((database) => {
      const application = database.applications.find(
        (candidate) => candidate.id === applicationId,
      );
      if (!application) return;
      Object.assign(application, cloned(review));
      updated = cloned(application);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }
}

export class MockServiceRepository
  extends MockRepositoryBase
  implements ServiceRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<Service[]> {
    return this.read(this.adapter.getSnapshot().services);
  }

  getById(serviceId: string): Result<Service | null> {
    const service =
      this.adapter
        .getSnapshot()
        .services.find((candidate) => candidate.id === serviceId) ?? null;
    return this.read(service);
  }

  listByBarberId(barberId: string): Result<Service[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .services.filter((service) => service.barberId === barberId),
    );
  }

  create(service: Service): Result<Service> {
    const database = this.adapter.getSnapshot();
    if (database.services.some((candidate) => candidate.id === service.id))
      return err("INVALID_INPUT");
    const nextService = cloned(service);
    this.adapter.update((draft) => {
      draft.services.push(cloned(nextService));
    });
    return this.read(nextService);
  }

  update(
    serviceId: string,
    patch: Partial<Pick<Service, "name" | "durationMinutes" | "price">>,
  ): Result<Service> {
    let updated: Service | null = null;
    this.adapter.update((database) => {
      const service = database.services.find(
        (candidate) => candidate.id === serviceId,
      );
      if (!service) return;
      Object.assign(service, cloned(patch));
      updated = cloned(service);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }

  delete(serviceId: string): Result<boolean> {
    let deleted = false;
    this.adapter.update((database) => {
      const index = database.services.findIndex(
        (service) => service.id === serviceId,
      );
      if (index < 0) return;
      database.services.splice(index, 1);
      deleted = true;
    });
    return ok(deleted);
  }
}

export class MockScheduleRepository
  extends MockRepositoryBase
  implements ScheduleRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  listByBarberId(barberId: string): Result<WeeklySchedule[]> {
    return this.read(
      getWeeklySchedules(this.adapter.getSnapshot(), barberId) ?? [],
    );
  }

  getForDay(
    barberId: string,
    day: WeeklySchedule["day"],
  ): Result<WeeklySchedule | null> {
    const schedule =
      getWeeklySchedules(this.adapter.getSnapshot(), barberId)?.find(
        (candidate) => candidate.day === day,
      ) ?? null;
    return this.read(schedule);
  }

  replaceForBarber(
    barberId: string,
    schedule: WeeklySchedule[],
  ): Result<WeeklySchedule[]> {
    const database = this.adapter.getSnapshot();
    const hasCompleteWeek =
      schedule.length === WEEK_DAY_COUNT &&
      WEEK_DAYS.every(
        (day) => schedule.filter((entry) => entry.day === day).length === 1,
      );
    if (
      !database.barbers.some((barber) => barber.id === barberId) ||
      !hasCompleteWeek ||
      schedule.some(
        (entry) => !isWeekDay(entry.day) || entry.barberId !== barberId,
      )
    ) {
      return err("SCHEDULE_INVALID");
    }

    const nextSchedule = cloned([...schedule].sort((a, b) => a.day - b.day));
    this.adapter.update((draft) => {
      draft.schedules = [
        ...draft.schedules.filter((entry) => entry.barberId !== barberId),
        ...cloned(nextSchedule),
      ];
    });
    return this.read(nextSchedule);
  }

  updateDay(
    barberId: string,
    day: WeeklySchedule["day"],
    schedule: WeeklySchedule,
  ): Result<WeeklySchedule> {
    if (
      !isWeekDay(day) ||
      schedule.day !== day ||
      schedule.barberId !== barberId
    ) {
      return err("SCHEDULE_INVALID");
    }
    let updated: WeeklySchedule | null = null;
    this.adapter.update((database) => {
      const index = database.schedules.findIndex(
        (entry) => entry.barberId === barberId && entry.day === day,
      );
      if (index < 0) return;
      database.schedules[index] = cloned(schedule);
      updated = cloned(schedule);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }
}

export class MockBlockedTimeRepository
  extends MockRepositoryBase
  implements BlockedTimeRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<BlockedTime[]> {
    return this.read(this.adapter.getSnapshot().blockedTimes);
  }

  getById(blockedTimeId: string): Result<BlockedTime | null> {
    const blockedTime =
      this.adapter
        .getSnapshot()
        .blockedTimes.find((candidate) => candidate.id === blockedTimeId) ??
      null;
    return this.read(blockedTime);
  }

  listByBarberId(barberId: string): Result<BlockedTime[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .blockedTimes.filter(
          (blockedTime) => blockedTime.barberId === barberId,
        ),
    );
  }

  listByBarberAndDate(barberId: string, date: string): Result<BlockedTime[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .blockedTimes.filter(
          (blockedTime) =>
            blockedTime.barberId === barberId && blockedTime.date === date,
        ),
    );
  }

  create(blockedTime: BlockedTime): Result<BlockedTime> {
    const database = this.adapter.getSnapshot();
    if (
      database.blockedTimes.some((candidate) => candidate.id === blockedTime.id)
    )
      return err("INVALID_INPUT");
    const nextBlockedTime = cloned(blockedTime);
    this.adapter.update((draft) => {
      draft.blockedTimes.push(cloned(nextBlockedTime));
    });
    return this.read(nextBlockedTime);
  }

  update(
    blockedTimeId: string,
    patch: Partial<Omit<BlockedTime, "id" | "barberId">>,
  ): Result<BlockedTime> {
    let updated: BlockedTime | null = null;
    this.adapter.update((database) => {
      const blockedTime = database.blockedTimes.find(
        (candidate) => candidate.id === blockedTimeId,
      );
      if (!blockedTime) return;
      Object.assign(blockedTime, cloned(patch));
      updated = cloned(blockedTime);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }

  delete(blockedTimeId: string): Result<boolean> {
    let deleted = false;
    this.adapter.update((database) => {
      const index = database.blockedTimes.findIndex(
        (blockedTime) => blockedTime.id === blockedTimeId,
      );
      if (index < 0) return;
      database.blockedTimes.splice(index, 1);
      deleted = true;
    });
    return ok(deleted);
  }
}

export class MockClaimRepository
  extends MockRepositoryBase
  implements ClaimRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<AppointmentClaim[]> {
    return this.read(this.adapter.getSnapshot().claims);
  }

  get(appointmentId: string, userId: string): Result<AppointmentClaim | null> {
    const claim =
      this.adapter
        .getSnapshot()
        .claims.find(
          (candidate) =>
            candidate.appointmentId === appointmentId &&
            candidate.userId === userId,
        ) ?? null;
    return this.read(claim);
  }

  listByUserId(userId: string): Result<AppointmentClaim[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .claims.filter((claim) => claim.userId === userId),
    );
  }

  listByStatus(status: AppointmentClaim["status"]): Result<AppointmentClaim[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .claims.filter((claim) => claim.status === status),
    );
  }

  put(claim: AppointmentClaim): Result<AppointmentClaim> {
    const nextClaim = cloned(claim);
    this.adapter.update((database) => {
      const index = database.claims.findIndex(
        (candidate) =>
          candidate.appointmentId === claim.appointmentId &&
          candidate.userId === claim.userId,
      );
      if (index >= 0) database.claims[index] = cloned(nextClaim);
      else database.claims.push(cloned(nextClaim));
    });
    return this.read(nextClaim);
  }
}

export class MockRatingRepository
  extends MockRepositoryBase
  implements RatingRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<AppointmentRating[]> {
    return this.read(this.adapter.getSnapshot().ratings);
  }

  get(
    appointmentId: string,
    raterType: AppointmentRating["raterType"],
  ): Result<AppointmentRating | null> {
    const rating =
      this.adapter
        .getSnapshot()
        .ratings.find(
          (candidate) =>
            candidate.appointmentId === appointmentId &&
            candidate.raterType === raterType,
        ) ?? null;
    return this.read(rating);
  }

  listByAppointmentId(appointmentId: string): Result<AppointmentRating[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .ratings.filter((rating) => rating.appointmentId === appointmentId),
    );
  }

  create(rating: AppointmentRating): Result<AppointmentRating> {
    const database = this.adapter.getSnapshot();
    const duplicate = database.ratings.some(
      (candidate) =>
        candidate.appointmentId === rating.appointmentId &&
        candidate.raterType === rating.raterType,
    );
    if (duplicate) return err("DUPLICATE_RATING");
    const nextRating = cloned(rating);
    this.adapter.update((draft) => {
      draft.ratings.push(cloned(nextRating));
    });
    return this.read(nextRating);
  }
}

export class MockNoShowReviewRepository
  extends MockRepositoryBase
  implements NoShowReviewRepository
{
  constructor(adapter: DemoDatabaseAdapter) {
    super(adapter);
  }

  list(): Result<NoShowReport[]> {
    return this.read(this.adapter.getSnapshot().noShowReports);
  }

  getById(reportId: string): Result<NoShowReport | null> {
    const report =
      this.adapter
        .getSnapshot()
        .noShowReports.find((candidate) => candidate.id === reportId) ?? null;
    return this.read(report);
  }

  getByAppointmentId(appointmentId: string): Result<NoShowReport | null> {
    const report =
      this.adapter
        .getSnapshot()
        .noShowReports.find(
          (candidate) => candidate.appointmentId === appointmentId,
        ) ?? null;
    return this.read(report);
  }

  listByBarberId(barberId: string): Result<NoShowReport[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .noShowReports.filter(
          (report) => report.reportingBarberId === barberId,
        ),
    );
  }

  listByStatus(status: NoShowReport["status"]): Result<NoShowReport[]> {
    return this.read(
      this.adapter
        .getSnapshot()
        .noShowReports.filter((report) => report.status === status),
    );
  }

  create(report: NoShowReport): Result<NoShowReport> {
    const database = this.adapter.getSnapshot();
    if (
      database.noShowReports.some(
        (candidate) =>
          candidate.id === report.id ||
          candidate.appointmentId === report.appointmentId,
      )
    ) {
      return err("INVALID_INPUT");
    }
    const nextReport = cloned(report);
    this.adapter.update((draft) => {
      draft.noShowReports.push(cloned(nextReport));
    });
    return this.read(nextReport);
  }

  updateReview(
    reportId: string,
    review: Pick<NoShowReport, "status" | "respondedAt">,
  ): Result<NoShowReport> {
    let updated: NoShowReport | null = null;
    this.adapter.update((database) => {
      const report = database.noShowReports.find(
        (candidate) => candidate.id === reportId,
      );
      if (!report) return;
      Object.assign(report, cloned(review));
      updated = cloned(report);
    });
    return updated ? this.read(updated) : err("NOT_FOUND");
  }
}

export interface MockRepositories {
  auth: AuthRepository;
  customers: CustomerProfileRepository;
  barbers: BarberRepository;
  appointments: AppointmentRepository;
  availability: AvailabilityReadRepository;
  applications: ApplicationRepository;
  services: ServiceRepository;
  schedules: ScheduleRepository;
  blockedTimes: BlockedTimeRepository;
  claims: ClaimRepository;
  ratings: RatingRepository;
  noShowReviews: NoShowReviewRepository;
}

export type ClientMockRepository = MockRepositories & DemoDatabaseAdapter;

export function createMockRepositories(
  adapter: DemoDatabaseAdapter,
): MockRepositories {
  return {
    auth: new MockAuthRepository(adapter),
    customers: new MockCustomerProfileRepository(adapter),
    barbers: new MockBarberRepository(adapter),
    appointments: new MockAppointmentRepository(adapter),
    availability: new MockAvailabilityReadRepository(adapter),
    applications: new MockApplicationRepository(adapter),
    services: new MockServiceRepository(adapter),
    schedules: new MockScheduleRepository(adapter),
    blockedTimes: new MockBlockedTimeRepository(adapter),
    claims: new MockClaimRepository(adapter),
    ratings: new MockRatingRepository(adapter),
    noShowReviews: new MockNoShowReviewRepository(adapter),
  };
}

/** Creates a client-safe, persistence-neutral repository over one snapshot. */
export function createClientRepository(
  snapshot: DemoDatabase = createSeedDatabase(),
): ClientMockRepository {
  const adapter = createRepositoryAdapter({ initialSnapshot: snapshot });
  return Object.assign(adapter, createMockRepositories(adapter));
}

export const createMockRepository = createClientRepository;

export type { DemoDatabaseAdapterOptions };
