import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  ApplicationStatus,
  Barber,
  BarberApplication,
  User,
} from "@/domain/types";
import { ApplicationStatus as ApplicationStatuses, Role } from "@/domain/types";
import { isValidNow, validateWorkInterval } from "./shared";

export interface BarberApplicationInput {
  userId: string;
  name: string;
  workStartTime: string;
  workEndTime: string;
}

export interface ValidateApplicationInput {
  user: User;
  name: string;
  workStartTime: string;
  workEndTime: string;
  applications: readonly BarberApplication[];
  barbers: readonly Barber[];
}

export function validateBarberApplication(
  input: ValidateApplicationInput,
): Result<BarberApplicationInput, DomainErrorCode> {
  if (!input.user.id || !input.user.phoneVerified)
    return err("APPLICATION_INVALID");
  if (
    input.user.roles.includes(Role.BARBER) ||
    input.barbers.some((barber) => barber.userId === input.user.id)
  ) {
    return err("ALREADY_BARBER");
  }
  if (!input.user.roles.includes(Role.CUSTOMER))
    return err("APPLICATION_INVALID");
  if (
    input.applications.some(
      (application) =>
        application.userId === input.user.id &&
        application.status === ApplicationStatuses.PENDING,
    )
  ) {
    return err("APPLICATION_ALREADY_PENDING");
  }

  const name = input.name.trim();
  if (!name) return err("APPLICATION_INVALID");
  const intervalResult = validateWorkInterval(
    input.workStartTime,
    input.workEndTime,
    "APPLICATION_INVALID",
  );
  if (!intervalResult.ok) return intervalResult;

  return ok({
    userId: input.user.id,
    name,
    workStartTime: input.workStartTime,
    workEndTime: input.workEndTime,
  });
}

export type ApplicationReviewDecision = "APPROVED" | "REJECTED";

export function reviewBarberApplication(
  application: BarberApplication,
  decision: ApplicationReviewDecision,
  reviewNote: string | null,
  now: Date,
): Result<BarberApplication, DomainErrorCode> {
  if (!isValidNow(now)) return err("APPLICATION_INVALID");
  if (application.status !== ApplicationStatuses.PENDING)
    return err("APPLICATION_ALREADY_REVIEWED");
  if (decision !== "APPROVED" && decision !== "REJECTED")
    return err("APPLICATION_INVALID");

  const note = reviewNote?.trim() ?? "";
  if (decision === "REJECTED" && !note) return err("APPLICATION_INVALID");
  const status: ApplicationStatus =
    decision === "APPROVED" ? "APPROVED" : "REJECTED";
  return ok({
    ...application,
    status,
    reviewedAt: now.toISOString(),
    reviewNote: note || null,
  });
}
