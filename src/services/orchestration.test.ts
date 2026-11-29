import { describe, expect, it } from "vitest";
import { appConfig } from "@/config/app";
import { policy } from "@/config/policy";
import { WEEK_DAY_COUNT, WeekDay } from "@/domain/weekday";
import type { DomainErrorCode, Result } from "@/domain/result";
import {
  ApplicationStatus,
  BookingSource,
  ClaimStatus,
  Role,
} from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createClientRepository } from "@/repositories/mock";
import { tehranIso } from "@/test/time";
import {
  createApplicationServices,
  createServiceRepositoryBundle,
} from "./index";

const TEST_NOW = new Date(tehranIso("2026-11-28", "08:00:00"));

function setup() {
  const client = createClientRepository();
  const repositories = createServiceRepositoryBundle(client);
  let now = new Date(TEST_NOW);
  const services = createApplicationServices(repositories, () => now);
  return {
    client,
    repositories,
    services,
    setNow: (next: Date) => {
      now = next;
    },
  };
}

function unwrap<T>(result: Result<T, DomainErrorCode>): T {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`Expected success, received ${result.error}`);
  return result.value;
}

function unwrapPresent<T>(result: Result<T | null, DomainErrorCode>): T {
  const value = unwrap(result);
  if (value === null) throw new Error("Expected a present value");
  return value;
}

describe("application service orchestration", () => {
  it("persists OTP attempts, enforces resend cooldown, and consumes a verified challenge", () => {
    const { client, services, setNow } = setup();
    const phone = "09121000001";
    client.auth.deleteOtpChallenge(phone);

    const requested = unwrap(services.auth.requestOtp("+98 912 100 0001"));
    expect(requested.phone).toBe(phone);
    expect(requested.code).toBe(policy.MOCK_OTP);

    expect(services.auth.verifyOtp(phone, "000000")).toEqual({
      ok: false,
      error: "INVALID_OTP",
    });
    expect(unwrapPresent(client.auth.getOtpChallenge(phone)).attempts).toBe(1);

    setNow(new Date(TEST_NOW.getTime() + 30_000));
    expect(services.auth.resendOtp(phone)).toEqual({
      ok: false,
      error: "OTP_RESEND_COOLDOWN",
    });

    setNow(new Date(TEST_NOW.getTime() + 60_000));
    const resent = unwrap(services.auth.resendOtp(phone));
    expect(resent.attempts).toBe(0);
    expect(resent.createdAt).toBe(
      new Date(TEST_NOW.getTime() + 60_000).toISOString(),
    );

    const user = unwrap(services.auth.verifyOtp(phone, policy.MOCK_OTP));
    expect(user?.id).toBe(DEMO_IDS.users.customer1);
    expect(client.auth.getOtpChallenge(phone)).toEqual({
      ok: true,
      value: null,
    });
  });

  it("approves a barber account and schedule without mutating active session roles", () => {
    const { client, services } = setup();
    const session = {
      userId: DEMO_IDS.users.customer4,
      activeSessionRoles: [Role.CUSTOMER],
      authenticated: true,
    };
    const originalSession = structuredClone(session);
    const existingSchedules = unwrap(
      client.schedules.listByBarberId(DEMO_IDS.barbers.arman),
    );

    const reviewed = unwrap(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "APPROVED",
          barberId: "barber-approved-test",
          slug: "approved-test",
        },
        {
          userId: DEMO_IDS.users.admin,
          activeSessionRoles: [Role.ADMIN],
          authenticated: true,
        },
      ),
    );

    expect(reviewed.application.status).toBe(ApplicationStatus.APPROVED);
    expect(reviewed.user.roles).toContain(Role.BARBER);
    expect(
      unwrapPresent(client.auth.findById(DEMO_IDS.users.customer4)).roles,
    ).toContain(Role.BARBER);
    expect(reviewed.barber?.userId).toBe(DEMO_IDS.users.customer4);
    expect(reviewed.schedules).toHaveLength(WEEK_DAY_COUNT);
    expect(
      reviewed.schedules.every(
        (entry) => entry.barberId === "barber-approved-test",
      ),
    ).toBe(true);
    expect(appConfig.defaultSchedule.closedDay).toBe(WeekDay.FRIDAY);
    expect(
      reviewed.schedules.find((entry) => entry.day === WeekDay.FRIDAY)?.active,
    ).toBe(false);
    expect(
      reviewed.schedules
        .filter((entry) => entry.day !== WeekDay.FRIDAY)
        .every((entry) => entry.active),
    ).toBe(true);
    expect(
      unwrap(client.schedules.listByBarberId("barber-approved-test")),
    ).toHaveLength(WEEK_DAY_COUNT);
    expect(
      unwrap(client.schedules.listByBarberId(DEMO_IDS.barbers.arman)),
    ).toEqual(existingSchedules);
    expect(session).toEqual(originalSession);
  });

  it("confirms a claim while preserving BARBER provenance and non-acceptance", () => {
    const { client, services } = setup();
    const appointmentId = DEMO_IDS.appointments.unclaimedGuest;
    const before = unwrapPresent(client.appointments.getById(appointmentId));
    const stateBefore = unwrapPresent(
      client.appointments.getInternalState(appointmentId),
    );

    const claimed = unwrap(
      services.claims.decide({
        appointmentId,
        userId: DEMO_IDS.users.customer1,
        session: {
          userId: DEMO_IDS.users.customer1,
          activeSessionRoles: [Role.CUSTOMER],
          authenticated: true,
        },
        decision: "CONFIRM",
      }),
    );

    expect(claimed.claim.status).toBe(ClaimStatus.CONFIRMED);
    expect(claimed.appointment.id).toBe(before.id);
    expect(claimed.appointment.barberId).toBe(before.barberId);
    expect(claimed.appointment.serviceId).toBe(before.serviceId);
    expect(claimed.appointment.bookingSource).toBe(BookingSource.BARBER);
    expect(claimed.appointment.customerAccepted).toBe(false);
    expect(claimed.appointment.status).toBe(before.status);
    expect(claimed.appointment.confirmationStatus).toBe(
      before.confirmationStatus,
    );

    const stateAfter = unwrapPresent(
      client.appointments.getInternalState(appointmentId),
    );
    expect(stateAfter.claimedGuest).toBe(true);
    expect(stateAfter.customerRatingEligible).toBe(
      stateBefore.customerRatingEligible,
    );
    expect(stateAfter.barberRatingEligible).toBe(
      stateBefore.barberRatingEligible,
    );
    expect(stateAfter.rescheduleAvailable).toBe(
      stateBefore.rescheduleAvailable,
    );
  });

  it("rejects an invalid lifecycle transition without changing the appointment", () => {
    const { client, services } = setup();
    const appointmentId = DEMO_IDS.appointments.upcomingBooked;
    const before = unwrapPresent(client.appointments.getById(appointmentId));

    expect(
      services.appointmentLifecycle.transition({
        appointmentId,
        targetStatus: "COMPLETED",
      }),
    ).toEqual({ ok: false, error: "INVALID_TRANSITION" });
    expect(client.appointments.getById(appointmentId)).toEqual({
      ok: true,
      value: before,
    });
  });
});
