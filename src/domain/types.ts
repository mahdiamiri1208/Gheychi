import type { WeekDay } from "./weekday";

export { WeekDay, WEEK_DAYS, WEEK_DAY_COUNT, isWeekDay } from "./weekday";

export const AppointmentStatus = {
  BOOKED: "BOOKED",
  ARRIVED: "ARRIVED",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
  NO_SHOW: "NO_SHOW",
} as const;
export type AppointmentStatus =
  (typeof AppointmentStatus)[keyof typeof AppointmentStatus];

export const BookingSource = {
  CUSTOMER: "CUSTOMER",
  BARBER: "BARBER",
} as const;
export type BookingSource = (typeof BookingSource)[keyof typeof BookingSource];

export const CancellationClassification = {
  CUSTOMER_REQUEST: "CUSTOMER_REQUEST",
  CUSTOMER_EARLY: "CUSTOMER_EARLY",
  CUSTOMER_LATE: "CUSTOMER_LATE",
  BARBER_REQUEST: "BARBER_REQUEST",
  BARBER_DELAY: "BARBER_DELAY",
  OTHER: "OTHER",
} as const;
export type CancellationClassification =
  (typeof CancellationClassification)[keyof typeof CancellationClassification];

export const ConfirmationStatus = {
  NOT_REQUIRED: "NOT_REQUIRED",
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  EXPIRED: "EXPIRED",
  REJECTED: "REJECTED",
} as const;
export type ConfirmationStatus =
  (typeof ConfirmationStatus)[keyof typeof ConfirmationStatus];

export const ApplicationStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;
export type ApplicationStatus =
  (typeof ApplicationStatus)[keyof typeof ApplicationStatus];

export const ClaimStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  REJECTED: "REJECTED",
} as const;
export type ClaimStatus = (typeof ClaimStatus)[keyof typeof ClaimStatus];

export const NoShowReviewStatus = {
  PENDING_CUSTOMER: "PENDING_CUSTOMER",
  CUSTOMER_CONFIRMED_ABSENCE: "CUSTOMER_CONFIRMED_ABSENCE",
  DISPUTED: "DISPUTED",
  NOT_APPLICABLE: "NOT_APPLICABLE",
} as const;
export type NoShowReviewStatus =
  (typeof NoShowReviewStatus)[keyof typeof NoShowReviewStatus];

export const Role = {
  CUSTOMER: "CUSTOMER",
  BARBER: "BARBER",
  ADMIN: "ADMIN",
} as const;
export type Role = (typeof Role)[keyof typeof Role];

export const RaterType = { CUSTOMER: "CUSTOMER", BARBER: "BARBER" } as const;
export type RaterType = (typeof RaterType)[keyof typeof RaterType];

export type ActiveAppointmentStatus =
  (typeof AppointmentStatus)["BOOKED"] | (typeof AppointmentStatus)["ARRIVED"];

export interface User {
  id: string;
  phone: string;
  phoneVerified: boolean;
  roles: Role[];
}

export interface MockSession {
  userId: string;
  activeSessionRoles: Role[];
  authenticated: boolean;
}

export interface Customer {
  id: string;
  userId: string;
  name: string;
  phone: string;
}

export interface Barber {
  id: string;
  userId: string;
  name: string;
  phone: string;
  workStartTime: string;
  workEndTime: string;
  slug?: string;
}

export interface Service {
  id: string;
  barberId: string;
  name: string;
  durationMinutes: number;
  price: number;
}

export interface Appointment {
  id: string;
  barberId: string;
  barberName: string;
  serviceId: string;
  serviceName: string;
  durationMinutes: number;
  date: string;
  time: string;
  endTime: string;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  guestName: string | null;
  guestPhone: string | null;
  status: AppointmentStatus;
  cancellationReason: CancellationClassification | null;
  cancellationNote: string | null;
  confirmationStatus: ConfirmationStatus;
  delayMinutes: number;
  expectedArrivalTime: string | null;
  bookingSource: BookingSource;
  customerAccepted: boolean;
}

export interface DelayHistoryEntry {
  at: string;
  delayMinutes: number;
  action: "ANNOUNCED" | "UPDATED" | "REMOVED";
}

export interface AppointmentInternalState {
  appointmentId: string;
  rescheduleAvailable: boolean;
  rescheduleAllowanceRemaining: number;
  barberDelayRemedyAvailable: boolean;
  maximumAnnouncedDelay: number;
  customerRatingEligible: boolean;
  barberRatingEligible: boolean;
  noShowDeadline: string | null;
  existingCustomerRating: number | null;
  existingBarberRating: number | null;
  noShowPenaltyApplied: boolean;
  delayHistory: DelayHistoryEntry[];
  claimedGuest: boolean;
  confirmationCode: string | null;
  confirmationExpiresAt: string | null;
  confirmationAttempts: number;
}

export interface WeeklySchedule {
  // Frontend-only ownership key; the SPEC's public shape remains day/time/active.
  barberId: string;
  day: WeekDay;
  startTime: string;
  endTime: string;
  active: boolean;
}

export interface BlockedTime {
  id: string;
  barberId: string;
  date: string;
  startTime: string;
  endTime: string;
  reason: string | null;
}

export interface BarberApplication {
  id: string;
  userId: string;
  name: string;
  workStartTime: string;
  workEndTime: string;
  status: ApplicationStatus;
  submittedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
}

export interface AppointmentClaim {
  appointmentId: string;
  userId: string;
  status: ClaimStatus;
  decidedAt: string | null;
}

export interface AppointmentRating {
  appointmentId: string;
  raterType: RaterType;
  rating: number;
  createdAt: string;
}

export interface NoShowReport {
  id: string;
  appointmentId: string;
  reportingBarberId: string;
  status: NoShowReviewStatus;
  reportedAt: string;
  respondedAt: string | null;
}

export interface OtpChallenge {
  phone: string;
  code: string;
  expiresAt: string;
  attempts: number;
  resendAvailableAt: string;
  createdAt: string;
}

export interface HistoricalConfirmation {
  appointmentId: string;
  code: string;
  expiresAt: string;
  attempts: number;
}

export interface DemoDatabase {
  users: User[];
  customers: Customer[];
  barbers: Barber[];
  services: Service[];
  appointments: Appointment[];
  appointmentInternalStates: AppointmentInternalState[];
  schedules: WeeklySchedule[];
  blockedTimes: BlockedTime[];
  applications: BarberApplication[];
  claims: AppointmentClaim[];
  ratings: AppointmentRating[];
  noShowReports: NoShowReport[];
  otpChallenges: OtpChallenge[];
  historicalConfirmations: HistoricalConfirmation[];
}

export interface AvailabilitySlot {
  startTime: string;
  endTime: string;
}

export interface AvailabilityDay {
  date: string;
  closed: boolean;
  slots: AvailabilitySlot[];
}
