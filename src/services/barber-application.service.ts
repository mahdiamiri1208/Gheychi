import { appConfig } from "@/config/app";
import { WEEK_DAYS } from "@/domain/weekday";
import {
  reviewBarberApplication,
  validateBarberApplication,
  validateWeeklySchedules,
  type ApplicationReviewDecision,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import {
  ApplicationStatus,
  Role,
  type Barber,
  type BarberApplication,
  type MockSession,
  type User,
  type WeeklySchedule,
} from "@/domain/types";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface SubmitBarberApplicationInput {
  id: string;
  userId: string;
  name: string;
  workStartTime: string;
  workEndTime: string;
}

export type ReviewBarberApplicationInput =
  | {
      applicationId: string;
      decision: Extract<ApplicationReviewDecision, "APPROVED">;
      barberId: string;
      slug?: string;
      reviewNote?: string | null;
    }
  | {
      applicationId: string;
      decision: Extract<ApplicationReviewDecision, "REJECTED">;
      reviewNote: string;
    };

export interface BarberApplicationReviewResult {
  application: BarberApplication;
  user: User;
  barber: Barber | null;
  schedules: WeeklySchedule[];
}

export type AdminBarberApplication = BarberApplication & {
  applicantPhone: string;
};

function assertAdmin(session: MockSession): Result<void> {
  return session.authenticated &&
    session.activeSessionRoles.includes(Role.ADMIN)
    ? ok(undefined)
    : err("ACCESS_DENIED");
}

function assertCustomer(session: MockSession): Result<void> {
  return session.authenticated &&
    session.activeSessionRoles.includes(Role.CUSTOMER)
    ? ok(undefined)
    : err("ACCESS_DENIED");
}

function createDefaultSchedules(
  barberId: string,
  workStartTime: string,
  workEndTime: string,
): WeeklySchedule[] {
  return WEEK_DAYS.map((day) => ({
    barberId,
    day,
    startTime: workStartTime,
    endTime: workEndTime,
    active: day !== appConfig.defaultSchedule.closedDay,
  }));
}

export class BarberApplicationService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  listForUser(session: MockSession): Result<BarberApplication[]> {
    const access = assertCustomer(session);
    if (!access.ok) return access;
    return this.repositories.applications.listByUserId(session.userId);
  }

  getForUser(
    applicationId: string,
    session: MockSession,
  ): Result<BarberApplication | null> {
    const access = assertCustomer(session);
    if (!access.ok) return access;
    const application = this.repositories.applications.getById(applicationId);
    if (!application.ok) return application;
    if (application.value && application.value.userId !== session.userId) {
      return err("ACCESS_DENIED");
    }
    return application;
  }

  listForAdmin(
    session: MockSession,
    status?: ApplicationStatus,
  ): Result<AdminBarberApplication[]> {
    const access = assertAdmin(session);
    if (!access.ok) return access;
    const applications = status
      ? this.repositories.applications.listByStatus(status)
      : this.repositories.applications.list();
    if (!applications.ok) return applications;

    const views: AdminBarberApplication[] = [];
    for (const application of applications.value) {
      const user = this.repositories.auth.findById(application.userId);
      if (!user.ok) return user;
      if (!user.value) return err("NOT_FOUND");
      views.push({ ...application, applicantPhone: user.value.phone });
    }
    return ok(views);
  }

  getForAdmin(
    applicationId: string,
    session: MockSession,
  ): Result<AdminBarberApplication | null> {
    const access = assertAdmin(session);
    if (!access.ok) return access;
    const application = this.repositories.applications.getById(applicationId);
    if (!application.ok) return application;
    if (!application.value) return ok(null);
    const user = this.repositories.auth.findById(application.value.userId);
    if (!user.ok) return user;
    if (!user.value) return err("NOT_FOUND");
    return ok({ ...application.value, applicantPhone: user.value.phone });
  }

  submit(
    input: SubmitBarberApplicationInput,
    session: MockSession,
  ): Result<BarberApplication> {
    const access = assertCustomer(session);
    if (!access.ok) return access;
    if (!input.id) return err("INVALID_INPUT");
    if (input.userId !== session.userId) return err("ACCESS_DENIED");
    const user = this.repositories.auth.findById(input.userId);
    if (!user.ok) return user;
    if (!user.value) return err("NOT_FOUND");

    const applications = this.repositories.applications.listByUserId(
      input.userId,
    );
    if (!applications.ok) return applications;
    const barbers = this.repositories.barbers.list();
    if (!barbers.ok) return barbers;

    const validated = validateBarberApplication({
      user: user.value,
      name: input.name,
      workStartTime: input.workStartTime,
      workEndTime: input.workEndTime,
      applications: applications.value,
      barbers: barbers.value,
    });
    if (!validated.ok) return validated;

    return this.repositories.applications.create({
      id: input.id,
      ...validated.value,
      status: ApplicationStatus.PENDING,
      submittedAt: this.now().toISOString(),
      reviewedAt: null,
      reviewNote: null,
    });
  }

  review(
    input: ReviewBarberApplicationInput,
    reviewer: MockSession,
  ): Result<BarberApplicationReviewResult> {
    const access = assertAdmin(reviewer);
    if (!access.ok) return access;
    const application = this.repositories.applications.getById(
      input.applicationId,
    );
    if (!application.ok) return application;
    if (!application.value) return err("NOT_FOUND");

    const reviewed = reviewBarberApplication(
      application.value,
      input.decision,
      input.reviewNote ?? null,
      this.now(),
    );
    if (!reviewed.ok) return reviewed;

    const user = this.repositories.auth.findById(application.value.userId);
    if (!user.ok) return user;
    if (!user.value) return err("NOT_FOUND");

    if (input.decision === "REJECTED") {
      const saved = this.repositories.applications.review(input.applicationId, {
        status: reviewed.value.status,
        reviewedAt: reviewed.value.reviewedAt,
        reviewNote: reviewed.value.reviewNote,
      });
      return saved.ok
        ? ok({
            application: saved.value,
            user: user.value,
            barber: null,
            schedules: [],
          })
        : saved;
    }

    if (!input.barberId) return err("INVALID_INPUT");
    const existingBarber = this.repositories.barbers.getByUserId(user.value.id);
    if (!existingBarber.ok) return existingBarber;
    if (
      user.value.roles.includes(Role.BARBER) ||
      existingBarber.value !== null
    ) {
      return err("ALREADY_BARBER");
    }

    const barbers = this.repositories.barbers.list();
    if (!barbers.ok) return barbers;
    if (barbers.value.some((barber) => barber.id === input.barberId))
      return err("INVALID_INPUT");

    const barber: Barber = {
      id: input.barberId,
      userId: user.value.id,
      name: application.value.name,
      phone: user.value.phone,
      workStartTime: application.value.workStartTime,
      workEndTime: application.value.workEndTime,
      slug: input.slug,
    };
    const schedules = createDefaultSchedules(
      input.barberId,
      application.value.workStartTime,
      application.value.workEndTime,
    );
    const validSchedules = validateWeeklySchedules(schedules, []);
    if (!validSchedules.ok) return validSchedules;

    const createdBarber = this.repositories.barbers.create(barber);
    if (!createdBarber.ok) return createdBarber;
    const savedSchedules = this.repositories.schedules.replaceForBarber(
      input.barberId,
      schedules,
    );
    if (!savedSchedules.ok) return savedSchedules;

    const updatedUser = this.repositories.accounts.addRole(
      user.value.id,
      Role.BARBER,
    );
    if (!updatedUser.ok) return updatedUser;

    const savedApplication = this.repositories.applications.review(
      input.applicationId,
      {
        status: reviewed.value.status,
        reviewedAt: reviewed.value.reviewedAt,
        reviewNote: reviewed.value.reviewNote,
      },
    );
    if (!savedApplication.ok) return savedApplication;

    return ok({
      application: savedApplication.value,
      user: updatedUser.value,
      barber: createdBarber.value,
      schedules: savedSchedules.value,
    });
  }
}
