import { APP_UTC_OFFSET } from "@/config/app";
import { WeekDay } from "@/domain/weekday";
import { expect } from "vitest";
import type { DomainErrorCode, Result } from "@/domain/result";
import type {
  Appointment,
  AppointmentInternalState,
  Barber,
  BarberApplication,
  BlockedTime,
  Customer,
  HistoricalConfirmation,
  NoShowReport,
  OtpChallenge,
  Service,
  User,
  WeeklySchedule,
} from "@/domain/types";
import { tehranDateTime } from "@/utils/time";

export const TEST_DATE = "2026-11-28";
export const TEST_NOW = tehranDateTime(TEST_DATE, "08:00");

export function at(date: string, time: string): Date {
  return time.length === 5
    ? tehranDateTime(date, time)
    : new Date(`${date}T${time}${APP_UTC_OFFSET}`);
}

export function makeAppointment(
  overrides: Partial<Appointment> = {},
): Appointment {
  return {
    id: "appointment-1",
    barberId: "barber-1",
    barberName: "آرایشگر",
    serviceId: "service-1",
    serviceName: "اصلاح",
    durationMinutes: 30,
    date: TEST_DATE,
    time: "10:00",
    endTime: "10:30",
    customerId: "customer-1",
    customerName: "مشتری",
    customerPhone: "09123456789",
    guestName: null,
    guestPhone: null,
    status: "BOOKED",
    cancellationReason: null,
    cancellationNote: null,
    confirmationStatus: "NOT_REQUIRED",
    delayMinutes: 0,
    expectedArrivalTime: null,
    bookingSource: "CUSTOMER",
    customerAccepted: true,
    ...overrides,
  };
}

export function makeInternalState(
  overrides: Partial<AppointmentInternalState> = {},
): AppointmentInternalState {
  return {
    appointmentId: "appointment-1",
    rescheduleAvailable: true,
    rescheduleAllowanceRemaining: 1,
    barberDelayRemedyAvailable: false,
    maximumAnnouncedDelay: 0,
    customerRatingEligible: true,
    barberRatingEligible: true,
    noShowDeadline: null,
    existingCustomerRating: null,
    existingBarberRating: null,
    noShowPenaltyApplied: false,
    delayHistory: [],
    claimedGuest: false,
    confirmationCode: null,
    confirmationExpiresAt: null,
    confirmationAttempts: 0,
    ...overrides,
  };
}

export function makeSchedule(
  overrides: Partial<WeeklySchedule> = {},
): WeeklySchedule {
  return {
    barberId: "barber-1",
    day: WeekDay.SATURDAY,
    startTime: "09:00",
    endTime: "13:00",
    active: true,
    ...overrides,
  };
}

export function makeBlock(overrides: Partial<BlockedTime> = {}): BlockedTime {
  return {
    id: "block-1",
    barberId: "barber-1",
    date: TEST_DATE,
    startTime: "10:30",
    endTime: "11:00",
    reason: null,
    ...overrides,
  };
}

export function makeCustomer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: "customer-1",
    userId: "user-customer",
    name: "مشتری",
    phone: "09123456789",
    ...overrides,
  };
}

export function makeCustomerUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-customer",
    phone: "09123456789",
    phoneVerified: true,
    roles: ["CUSTOMER"],
    ...overrides,
  };
}

export function makeBarber(overrides: Partial<Barber> = {}): Barber {
  return {
    id: "barber-1",
    userId: "user-barber",
    name: "آرایشگر",
    phone: "09120000000",
    workStartTime: "09:00",
    workEndTime: "18:00",
    ...overrides,
  };
}

export function makeBarberUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-barber",
    phone: "09120000000",
    phoneVerified: true,
    roles: ["BARBER"],
    ...overrides,
  };
}

export function makeService(overrides: Partial<Service> = {}): Service {
  return {
    id: "service-1",
    barberId: "barber-1",
    name: "اصلاح",
    durationMinutes: 30,
    price: 100_000,
    ...overrides,
  };
}

export function makeApplication(
  overrides: Partial<BarberApplication> = {},
): BarberApplication {
  return {
    id: "application-1",
    userId: "user-customer",
    name: "آرایشگر جدید",
    workStartTime: "09:00",
    workEndTime: "18:00",
    status: "PENDING",
    submittedAt: TEST_NOW.toISOString(),
    reviewedAt: null,
    reviewNote: null,
    ...overrides,
  };
}

export function makeOtp(overrides: Partial<OtpChallenge> = {}): OtpChallenge {
  return {
    phone: "09123456789",
    code: "123456",
    expiresAt: at(TEST_DATE, "08:05").toISOString(),
    attempts: 0,
    resendAvailableAt: at(TEST_DATE, "08:01").toISOString(),
    createdAt: TEST_NOW.toISOString(),
    ...overrides,
  };
}

export function makeConfirmation(
  overrides: Partial<HistoricalConfirmation> = {},
): HistoricalConfirmation {
  return {
    appointmentId: "appointment-1",
    code: "123456",
    expiresAt: at(TEST_DATE, "08:15").toISOString(),
    attempts: 0,
    ...overrides,
  };
}

export function makeNoShowReport(
  overrides: Partial<NoShowReport> = {},
): NoShowReport {
  return {
    id: "report-1",
    appointmentId: "appointment-1",
    reportingBarberId: "barber-1",
    status: "PENDING_CUSTOMER",
    reportedAt: at(TEST_DATE, "10:15").toISOString(),
    respondedAt: null,
    ...overrides,
  };
}

export function unwrap<T>(result: Result<T, DomainErrorCode>): T {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`Expected success, received ${result.error}`);
  return result.value;
}

export function expectDomainError<T>(
  result: Result<T, DomainErrorCode>,
  error: DomainErrorCode,
): void {
  expect(result).toEqual({ ok: false, error });
}
