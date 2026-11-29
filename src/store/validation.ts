import {
  ApplicationStatus,
  AppointmentStatus,
  BookingSource,
  CancellationClassification,
  ClaimStatus,
  ConfirmationStatus,
  NoShowReviewStatus,
  RaterType,
  Role,
  type DemoDatabase,
  type MockSession,
  type User,
} from "@/domain/types";
import { isWeekDay } from "@/domain/weekday";
import { isValidIsoDate } from "@/domain/policies/shared";
import { isValidTime } from "@/utils/time";

type RecordValue = Record<string, unknown>;

function isRecord(value: unknown): value is RecordValue {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function hasStrings(value: RecordValue, fields: readonly string[]): boolean {
  return fields.every(
    (field) => typeof value[field] === "string" && value[field].length > 0,
  );
}

function hasNumbers(value: RecordValue, fields: readonly string[]): boolean {
  return fields.every(
    (field) =>
      typeof value[field] === "number" &&
      Number.isFinite(value[field] as number),
  );
}

function hasBooleans(value: RecordValue, fields: readonly string[]): boolean {
  return fields.every((field) => typeof value[field] === "boolean");
}

function isNullableString(value: unknown): boolean {
  return value === null || typeof value === "string";
}

function isNullableNumber(value: unknown): boolean {
  return (
    value === null || (typeof value === "number" && Number.isFinite(value))
  );
}

function isTimestamp(value: unknown): boolean {
  return (
    typeof value === "string" && Number.isFinite(new Date(value).getTime())
  );
}

function isNullableTimestamp(value: unknown): boolean {
  return value === null || isTimestamp(value);
}

function isOneOf<T extends string>(
  value: unknown,
  values: readonly T[],
): value is T {
  return typeof value === "string" && values.includes(value as T);
}

const roles = Object.values(Role);
const appointmentStatuses = Object.values(AppointmentStatus);
const applicationStatuses = Object.values(ApplicationStatus);
const bookingSources = Object.values(BookingSource);
const cancellationClassifications = Object.values(CancellationClassification);
const claimStatuses = Object.values(ClaimStatus);
const confirmationStatuses = Object.values(ConfirmationStatus);
const noShowReviewStatuses = Object.values(NoShowReviewStatus);
const raterTypes = Object.values(RaterType);

function isUser(value: unknown): value is User {
  return (
    isRecord(value) &&
    hasStrings(value, ["id", "phone"]) &&
    hasBooleans(value, ["phoneVerified"]) &&
    Array.isArray(value.roles) &&
    value.roles.every((role) => isOneOf(role, roles))
  );
}

function isAppointment(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasStrings(value, [
      "id",
      "barberId",
      "barberName",
      "serviceId",
      "serviceName",
      "date",
      "time",
      "endTime",
    ]) &&
    isValidIsoDate(value.date as string) &&
    isValidTime(value.time as string) &&
    isValidTime(value.endTime as string) &&
    [
      "customerId",
      "customerName",
      "customerPhone",
      "guestName",
      "guestPhone",
      "cancellationNote",
      "expectedArrivalTime",
    ].every((field) => isNullableString(value[field])) &&
    isOneOf(value.status, appointmentStatuses) &&
    (value.cancellationReason === null ||
      isOneOf(value.cancellationReason, cancellationClassifications)) &&
    isOneOf(value.confirmationStatus, confirmationStatuses) &&
    isOneOf(value.bookingSource, bookingSources) &&
    hasNumbers(value, ["delayMinutes"]) &&
    hasBooleans(value, ["customerAccepted"])
  );
}

function isInternalState(value: unknown): boolean {
  return (
    isRecord(value) &&
    hasStrings(value, ["appointmentId"]) &&
    hasBooleans(value, [
      "rescheduleAvailable",
      "barberDelayRemedyAvailable",
      "customerRatingEligible",
      "barberRatingEligible",
      "noShowPenaltyApplied",
      "claimedGuest",
    ]) &&
    hasNumbers(value, [
      "rescheduleAllowanceRemaining",
      "maximumAnnouncedDelay",
      "confirmationAttempts",
    ]) &&
    isNullableTimestamp(value.noShowDeadline) &&
    isNullableNumber(value.existingCustomerRating) &&
    isNullableNumber(value.existingBarberRating) &&
    isNullableString(value.confirmationCode) &&
    isNullableTimestamp(value.confirmationExpiresAt) &&
    Array.isArray(value.delayHistory) &&
    value.delayHistory.every(
      (entry) =>
        isRecord(entry) &&
        isTimestamp(entry.at) &&
        typeof entry.delayMinutes === "number" &&
        Number.isFinite(entry.delayMinutes) &&
        isOneOf(entry.action, ["ANNOUNCED", "UPDATED", "REMOVED"]),
    )
  );
}

export function isDemoDatabase(value: unknown): value is DemoDatabase {
  if (!isRecord(value)) return false;
  const collections = [
    "users",
    "customers",
    "barbers",
    "services",
    "appointments",
    "appointmentInternalStates",
    "schedules",
    "blockedTimes",
    "applications",
    "claims",
    "ratings",
    "noShowReports",
    "otpChallenges",
    "historicalConfirmations",
  ] as const;
  if (!collections.every((key) => Array.isArray(value[key]))) return false;

  const database = value as unknown as DemoDatabase;
  return (
    database.users.every(isUser) &&
    database.customers.every(
      (customer) =>
        isRecord(customer) &&
        hasStrings(customer, ["id", "userId", "name", "phone"]),
    ) &&
    database.barbers.every(
      (barber) =>
        isRecord(barber) &&
        hasStrings(barber, [
          "id",
          "userId",
          "name",
          "phone",
          "workStartTime",
          "workEndTime",
        ]) &&
        (barber.slug === undefined || typeof barber.slug === "string"),
    ) &&
    database.services.every(
      (service) =>
        isRecord(service) &&
        hasStrings(service, ["id", "barberId", "name"]) &&
        hasNumbers(service, ["durationMinutes", "price"]),
    ) &&
    database.appointments.every(isAppointment) &&
    database.appointmentInternalStates.every(isInternalState) &&
    database.schedules.every(
      (schedule) =>
        isRecord(schedule) &&
        hasStrings(schedule, ["barberId", "startTime", "endTime"]) &&
        isWeekDay(schedule.day) &&
        hasBooleans(schedule, ["active"]),
    ) &&
    database.blockedTimes.every(
      (blockedTime) =>
        isRecord(blockedTime) &&
        hasStrings(blockedTime, [
          "id",
          "barberId",
          "date",
          "startTime",
          "endTime",
        ]) &&
        isValidIsoDate(blockedTime.date) &&
        isValidTime(blockedTime.startTime) &&
        isValidTime(blockedTime.endTime) &&
        isNullableString(blockedTime.reason),
    ) &&
    database.applications.every(
      (application) =>
        isRecord(application) &&
        hasStrings(application, [
          "id",
          "userId",
          "name",
          "workStartTime",
          "workEndTime",
          "submittedAt",
        ]) &&
        isOneOf(application.status, applicationStatuses) &&
        isNullableTimestamp(application.reviewedAt) &&
        isNullableString(application.reviewNote),
    ) &&
    database.claims.every(
      (claim) =>
        isRecord(claim) &&
        hasStrings(claim, ["appointmentId", "userId"]) &&
        isOneOf(claim.status, claimStatuses) &&
        isNullableTimestamp(claim.decidedAt),
    ) &&
    database.ratings.every(
      (rating) =>
        isRecord(rating) &&
        hasStrings(rating, ["appointmentId", "createdAt"]) &&
        isOneOf(rating.raterType, raterTypes) &&
        hasNumbers(rating, ["rating"]),
    ) &&
    database.noShowReports.every(
      (report) =>
        isRecord(report) &&
        hasStrings(report, [
          "id",
          "appointmentId",
          "reportingBarberId",
          "reportedAt",
        ]) &&
        isOneOf(report.status, noShowReviewStatuses) &&
        isNullableTimestamp(report.respondedAt),
    ) &&
    database.otpChallenges.every(
      (challenge) =>
        isRecord(challenge) &&
        hasStrings(challenge, [
          "phone",
          "code",
          "expiresAt",
          "resendAvailableAt",
          "createdAt",
        ]) &&
        hasNumbers(challenge, ["attempts"]),
    ) &&
    database.historicalConfirmations.every(
      (confirmation) =>
        isRecord(confirmation) &&
        hasStrings(confirmation, ["appointmentId", "code", "expiresAt"]) &&
        hasNumbers(confirmation, ["attempts"]),
    )
  );
}

export function isMockSession(
  value: unknown,
  users: readonly User[],
): value is MockSession {
  if (!isRecord(value)) return false;
  if (
    !hasStrings(value, ["userId"]) ||
    typeof value.authenticated !== "boolean" ||
    !Array.isArray(value.activeSessionRoles) ||
    !value.activeSessionRoles.every((role) => isOneOf(role, roles))
  ) {
    return false;
  }
  if (!value.authenticated) return true;
  const user = users.find((candidate) => candidate.id === value.userId);
  return Boolean(
    user &&
    value.activeSessionRoles.every((role) => user.roles.includes(role as Role)),
  );
}

export function isClockState(
  value: unknown,
): value is { nowIso: string; mode: "real" | "manual" } {
  return (
    isRecord(value) &&
    isTimestamp(value.nowIso) &&
    (value.mode === "real" || value.mode === "manual")
  );
}
