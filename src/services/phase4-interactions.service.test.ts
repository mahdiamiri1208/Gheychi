import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createClientRepository } from "@/repositories/mock";
import { tehranIso } from "@/test/time";
import { createApplicationServices, createServiceRepositoryBundle } from ".";
import type { DomainErrorCode, Result } from "@/domain/result";
import {
  BookingSource,
  ClaimStatus,
  Role,
  type MockSession,
} from "@/domain/types";

const DEMO = tehranIso("2026-11-28", "10:00:00");

function setup(now = DEMO) {
  const client = createClientRepository();
  let current = new Date(now);
  const services = createApplicationServices(
    createServiceRepositoryBundle(client),
    () => current,
  );
  return {
    client,
    services,
    setNow: (next: string) => {
      current = new Date(next);
    },
  };
}

function unwrap<T>(result: Result<T, DomainErrorCode>): T {
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(`Expected success, received ${result.error}`);
  return result.value;
}

function customerSession(userId: string): MockSession {
  return {
    userId,
    activeSessionRoles: [Role.CUSTOMER],
    authenticated: true,
  };
}

describe("Phase 4 scripted appointment interactions", () => {
  it("reschedules at T-121 and T-120, blocks T-119, and consumes one allowance", () => {
    const target = { date: "2026-11-29", time: "12:00" };
    const cases = [
      { now: tehranIso("2026-11-28", "10:29:00"), allowed: true },
      { now: tehranIso("2026-11-28", "10:30:00"), allowed: true },
      { now: tehranIso("2026-11-28", "10:31:00"), allowed: false },
    ];

    for (const entry of cases) {
      const scoped = setup(entry.now);
      const scopedResult = scoped.services.appointmentReschedule.reschedule({
        appointmentId: DEMO_IDS.appointments.normalReschedule,
        customerId: DEMO_IDS.customers.customer5,
        ...target,
      });
      if (entry.allowed) {
        const decision = unwrap(scopedResult);
        expect(decision.appointment.id).toBe(
          DEMO_IDS.appointments.normalReschedule,
        );
        expect(decision.appointment.barberId).toBe(DEMO_IDS.barbers.saman);
        expect(decision.appointment.serviceId).toBe(
          DEMO_IDS.services.samanHair,
        );
        expect(decision.usesDelayRemedy).toBe(false);
        expect(decision.consumesAllowance).toBe(true);
        expect(decision.internalState.rescheduleAllowanceRemaining).toBe(0);
        expect(decision.internalState.rescheduleAvailable).toBe(false);
      } else {
        expect(scopedResult).toEqual({
          ok: false,
          error: "RESCHEDULE_CUTOFF_PASSED",
        });
      }
    }
  });

  it("lets a T-30 delay remedy bypass the cutoff without consuming allowance", () => {
    const { services } = setup(tehranIso("2026-11-28", "10:00:00"));
    const before = unwrap(
      services.appointments.getWithState(
        DEMO_IDS.appointments.bookedDelayRemedy,
      ),
    );
    const decision = unwrap(
      services.appointmentReschedule.reschedule({
        appointmentId: DEMO_IDS.appointments.bookedDelayRemedy,
        customerId: DEMO_IDS.customers.customer4,
        date: "2026-11-28",
        time: "11:00",
      }),
    );

    expect(decision.usesDelayRemedy).toBe(true);
    expect(decision.consumesAllowance).toBe(false);
    expect(decision.appointment.id).toBe(before.appointment.id);
    expect(decision.appointment.barberId).toBe(before.appointment.barberId);
    expect(decision.appointment.serviceId).toBe(before.appointment.serviceId);
    expect(decision.internalState.rescheduleAllowanceRemaining).toBe(
      before.internalState.rescheduleAllowanceRemaining,
    );
    expect(decision.internalState.barberDelayRemedyAvailable).toBe(false);
  });

  it("shows an announced delay immediately and classifies cancellation as BARBER_DELAY", () => {
    const { services } = setup(tehranIso("2026-11-28", "12:00:00"));
    const delayed = unwrap(
      services.appointmentDelay.applyDelay(
        {
          appointmentId: DEMO_IDS.appointments.normalReschedule,
          barberId: DEMO_IDS.barbers.saman,
        },
        25,
      ),
    );

    expect(delayed.appointment.time).toBe("12:30");
    expect(delayed.appointment.expectedArrivalTime).toBe("12:55");
    const visible = unwrap(
      services.appointments.getWithState(
        DEMO_IDS.appointments.normalReschedule,
      ),
    );
    expect(visible.appointment.expectedArrivalTime).toBe("12:55");

    const cancelled = unwrap(
      services.appointmentCancellation.cancel({
        appointmentId: DEMO_IDS.appointments.normalReschedule,
        actor: "CUSTOMER",
        customerId: DEMO_IDS.customers.customer5,
      }),
    );
    expect(cancelled.status).toBe("CANCELLED");
    expect(cancelled.cancellationReason).toBe("BARBER_DELAY");
  });

  it("does not shorten an established no-show deadline after reducing or removing delay", () => {
    const { services } = setup(tehranIso("2026-11-28", "12:00:00"));
    const announced = unwrap(
      services.appointmentDelay.applyDelay(
        {
          appointmentId: DEMO_IDS.appointments.normalReschedule,
          barberId: DEMO_IDS.barbers.saman,
        },
        60,
      ),
    );
    const reduced = unwrap(
      services.appointmentDelay.applyDelay(
        {
          appointmentId: DEMO_IDS.appointments.normalReschedule,
          barberId: DEMO_IDS.barbers.saman,
        },
        30,
      ),
    );
    const removed = unwrap(
      services.appointmentDelay.removeDelay({
        appointmentId: DEMO_IDS.appointments.normalReschedule,
        barberId: DEMO_IDS.barbers.saman,
      }),
    );

    const deadline = announced.internalState.noShowDeadline;
    expect(deadline).toBe("2026-11-28T10:15:00.000Z");
    expect(reduced.internalState.noShowDeadline).toBe(deadline);
    expect(removed.internalState.noShowDeadline).toBe(deadline);
    expect(removed.internalState.maximumAnnouncedDelay).toBe(60);
    expect(removed.internalState.barberDelayRemedyAvailable).toBe(true);
    expect(
      removed.internalState.delayHistory.map((entry) => entry.action),
    ).toEqual(["ANNOUNCED", "UPDATED", "REMOVED"]);
  });

  it("blocks no-show before the deadline and applies accepted/guest review states", () => {
    const accepted = setup(tehranIso("2026-11-28", "11:44:00"));
    expect(
      accepted.services.noShowReviews.markNoShow({
        appointmentId: DEMO_IDS.appointments.noShowAcceptedBooked,
        reportingBarberId: DEMO_IDS.barbers.bardia,
        reportId: "report-test-accepted",
      }),
    ).toEqual({ ok: false, error: "NO_SHOW_TOO_EARLY" });

    accepted.setNow(tehranIso("2026-11-28", "11:45:00"));
    const marked = unwrap(
      accepted.services.noShowReviews.markNoShow({
        appointmentId: DEMO_IDS.appointments.noShowAcceptedBooked,
        reportingBarberId: DEMO_IDS.barbers.bardia,
        reportId: "report-test-accepted",
      }),
    );
    expect(marked.report.status).toBe("PENDING_CUSTOMER");
    expect(marked.appointment.status).toBe("NO_SHOW");

    const confirmed = unwrap(
      accepted.services.noShowReviews.respond({
        reportId: marked.report.id,
        customerUserId: DEMO_IDS.users.customer3,
        response: "CONFIRM_ABSENCE",
      }),
    );
    expect(confirmed.penaltyApplied).toBe(true);
    expect(confirmed.internalState.noShowPenaltyApplied).toBe(true);
    expect(
      accepted.services.noShowReviews.respond({
        reportId: marked.report.id,
        customerUserId: DEMO_IDS.users.customer3,
        response: "DISPUTE",
      }),
    ).toEqual({
      ok: false,
      error: "NO_SHOW_RESPONSE_ALREADY_SUBMITTED",
    });

    const disputed = setup(tehranIso("2026-11-28", "11:45:00"));
    const disputedReport = unwrap(
      disputed.services.noShowReviews.markNoShow({
        appointmentId: DEMO_IDS.appointments.noShowAcceptedBooked,
        reportingBarberId: DEMO_IDS.barbers.bardia,
        reportId: "report-test-disputed",
      }),
    );
    const dispute = unwrap(
      disputed.services.noShowReviews.respond({
        reportId: disputedReport.report.id,
        customerUserId: DEMO_IDS.users.customer3,
        response: "DISPUTE",
      }),
    );
    expect(dispute.penaltyApplied).toBe(false);
    expect(dispute.internalState.noShowPenaltyApplied).toBe(false);

    const guest = setup(tehranIso("2026-11-28", "12:45:00"));
    const guestReport = unwrap(
      guest.services.noShowReviews.markNoShow({
        appointmentId: DEMO_IDS.appointments.noShowGuestBooked,
        reportingBarberId: DEMO_IDS.barbers.bardia,
        reportId: "report-test-guest",
      }),
    );
    expect(guestReport.report.status).toBe("NOT_APPLICABLE");
  });

  it("claims and rejects guest appointments without changing provenance or acceptance", () => {
    const confirmed = setup();
    const claimable = unwrap(
      confirmed.services.claims.listClaimable(DEMO_IDS.users.customer1),
    );
    expect(claimable.map((appointment) => appointment.id)).toContain(
      DEMO_IDS.appointments.unclaimedGuest,
    );

    const claimed = unwrap(
      confirmed.services.claims.decide({
        appointmentId: DEMO_IDS.appointments.unclaimedGuest,
        userId: DEMO_IDS.users.customer1,
        session: customerSession(DEMO_IDS.users.customer1),
        decision: "CONFIRM",
      }),
    );
    expect(claimed.claim.status).toBe(ClaimStatus.CONFIRMED);
    expect(claimed.appointment.customerId).toBe(DEMO_IDS.customers.customer1);
    expect(claimed.appointment.bookingSource).toBe(BookingSource.BARBER);
    expect(claimed.appointment.customerAccepted).toBe(false);
    expect(claimed.appointment.status).toBe("BOOKED");
    expect(
      unwrap(
        confirmed.services.appointments.listByCustomerId(
          DEMO_IDS.customers.customer1,
        ),
      ).some(
        (appointment) =>
          appointment.id === DEMO_IDS.appointments.unclaimedGuest,
      ),
    ).toBe(true);

    confirmed.client.appointments.update(DEMO_IDS.appointments.unclaimedGuest, {
      status: "COMPLETED",
    });
    expect(
      confirmed.services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.unclaimedGuest,
        raterId: DEMO_IDS.users.customer1,
        raterType: "CUSTOMER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "RATING_NOT_ELIGIBLE" });

    const rejected = setup();
    expect(
      unwrap(rejected.services.claims.listClaimable(DEMO_IDS.users.customer1))
        .length,
    ).toBeGreaterThan(0);
    unwrap(
      rejected.services.claims.decide({
        appointmentId: DEMO_IDS.appointments.unclaimedGuest,
        userId: DEMO_IDS.users.customer1,
        session: customerSession(DEMO_IDS.users.customer1),
        decision: "REJECT",
      }),
    );
    expect(
      unwrap(rejected.services.claims.listClaimable(DEMO_IDS.users.customer1)),
    ).toHaveLength(0);
    expect(
      unwrap(
        rejected.client.appointments.getById(
          DEMO_IDS.appointments.unclaimedGuest,
        ),
      ),
    ).toMatchObject({ status: "BOOKED", customerId: null });
    expect(
      rejected.services.claims.decide({
        appointmentId: DEMO_IDS.appointments.unclaimedGuest,
        userId: DEMO_IDS.users.customer1,
        session: customerSession(DEMO_IDS.users.customer1),
        decision: "CONFIRM",
      }),
    ).toEqual({ ok: false, error: "CLAIM_ALREADY_DECIDED" });
  });

  it("blocks duplicate and ineligible ratings with the correct codes", () => {
    const { services } = setup();
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.completedRated,
        raterId: DEMO_IDS.users.customer2,
        raterType: "CUSTOMER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "DUPLICATE_RATING" });
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.completedIneligible,
        raterId: DEMO_IDS.users.customer3,
        raterType: "CUSTOMER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "RATING_NOT_ELIGIBLE" });
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.upcomingBooked,
        raterId: DEMO_IDS.users.customer1,
        raterType: "CUSTOMER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "RATING_NOT_ELIGIBLE" });
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.completedRated,
        raterId: DEMO_IDS.users.barberArman,
        raterType: "BARBER",
        rating: 4,
      }),
    ).toEqual({ ok: false, error: "DUPLICATE_RATING" });
  });

  it("confirms historical codes once, counts failures, and expires by clock", () => {
    const valid = setup();
    expect(
      unwrap(
        valid.services.historicalConfirmations.verify(
          DEMO_IDS.appointments.confirmationPending,
          "483920",
        ),
      ).appointment.confirmationStatus,
    ).toBe("CONFIRMED");

    const wrong = setup();
    expect(
      wrong.services.historicalConfirmations.verify(
        DEMO_IDS.appointments.confirmationPending,
        "000000",
      ),
    ).toEqual({ ok: false, error: "CONFIRMATION_INVALID_CODE" });
    const attempts = unwrap(
      wrong.services.historicalConfirmations.getState(
        DEMO_IDS.appointments.confirmationPending,
      ),
    ).confirmation?.attempts;
    expect(attempts).toBe(1);

    for (let index = 0; index < 4; index += 1) {
      wrong.services.historicalConfirmations.verify(
        DEMO_IDS.appointments.confirmationPending,
        "000000",
      );
    }
    expect(
      wrong.services.historicalConfirmations.verify(
        DEMO_IDS.appointments.confirmationPending,
        "483920",
      ),
    ).toEqual({ ok: false, error: "CONFIRMATION_ATTEMPTS_EXCEEDED" });

    const expired = setup(tehranIso("2026-11-30", "12:15:00"));
    const state = unwrap(
      expired.services.historicalConfirmations.getState(
        DEMO_IDS.appointments.confirmationPending,
      ),
    );
    expect(state.status).toBe("EXPIRED");
    expect(state.appointment.status).toBe("CANCELLED");
    const availability = unwrap(
      expired.services.availability.getDay({
        barberId: DEMO_IDS.barbers.bardia,
        date: "2026-11-30",
        durationMinutes: 30,
      }),
    );
    expect(availability.slots.some((slot) => slot.startTime === "12:30")).toBe(
      true,
    );
  });
});

describe("Phase 4 ownership boundaries", () => {
  it("denies barber-side actions for another barber's appointment", () => {
    const { services } = setup(tehranIso("2026-11-28", "11:45:00"));
    expect(
      services.appointmentDelay.applyDelay(
        {
          appointmentId: DEMO_IDS.appointments.bookedDelayRemedy,
          barberId: DEMO_IDS.barbers.saman,
        },
        10,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.noShowReviews.markNoShow({
        appointmentId: DEMO_IDS.appointments.noShowAcceptedBooked,
        reportingBarberId: DEMO_IDS.barbers.saman,
        reportId: "report-wrong-owner",
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.completedDualCustomer,
        raterId: DEMO_IDS.users.barberArman,
        raterType: "BARBER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.appointmentLifecycle.markArrived(
        DEMO_IDS.appointments.noShowAcceptedBooked,
        undefined,
        DEMO_IDS.barbers.saman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
  });

  it("denies customer-side actions for another customer's appointment", () => {
    const { services } = setup();
    expect(
      services.appointmentReschedule.reschedule({
        appointmentId: DEMO_IDS.appointments.normalReschedule,
        customerId: DEMO_IDS.customers.customer1,
        date: "2026-11-29",
        time: "12:00",
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.noShowReviews.respond({
        reportId: DEMO_IDS.noShowReports.pending,
        customerUserId: DEMO_IDS.users.customer1,
        response: "DISPUTE",
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.ratings.submit({
        appointmentId: DEMO_IDS.appointments.completedRated,
        raterId: DEMO_IDS.users.customer1,
        raterType: "CUSTOMER",
        rating: 5,
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.claims.decide({
        appointmentId: DEMO_IDS.appointments.rejectedClaimGuest,
        userId: DEMO_IDS.users.customer1,
        session: customerSession(DEMO_IDS.users.customer1),
        decision: "CONFIRM",
      }),
    ).toEqual({ ok: false, error: "CLAIM_INVALID" });
  });
});
