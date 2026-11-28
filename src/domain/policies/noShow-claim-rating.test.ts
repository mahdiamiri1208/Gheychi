import { describe, expect, it } from "vitest";
import {
  applyAppointmentDelay,
  decideAppointmentClaim,
  markAppointmentNoShow,
  removeAppointmentDelay,
  respondToNoShow,
  submitAppointmentRating,
  type DecideClaimInput,
  type NoShowResponseInput,
  type SubmitRatingInput,
} from "@/domain/policies";
import type { AppointmentClaim, AppointmentRating } from "@/domain/types";
import { BookingSource, ClaimStatus } from "@/domain/types";
import {
  TEST_DATE,
  TEST_NOW,
  at,
  expectDomainError,
  makeAppointment,
  makeBarber,
  makeBarberUser,
  makeCustomer,
  makeCustomerUser,
  makeInternalState,
  makeNoShowReport,
  unwrap,
} from "./test-fixtures";

function guestAppointment() {
  return makeAppointment({
    bookingSource: BookingSource.BARBER,
    customerId: null,
    customerName: null,
    customerPhone: null,
    guestName: "مهمان",
    guestPhone: "+98 912 345 6789",
    customerAccepted: false,
  });
}

function claim(overrides: Partial<DecideClaimInput> = {}) {
  const user = makeCustomerUser();
  return decideAppointmentClaim({
    appointment: guestAppointment(),
    user,
    session: {
      userId: user.id,
      activeSessionRoles: ["CUSTOMER"],
      authenticated: true,
    },
    customer: makeCustomer(),
    existingClaims: [],
    decision: "CONFIRM",
    now: TEST_NOW,
    ...overrides,
  });
}

describe("claim policy", () => {
  it("matches normalized phones and confirms an unowned guest appointment", () => {
    const result = unwrap(claim());
    expect(result.claim.status).toBe(ClaimStatus.CONFIRMED);
    expect(result.claim.decidedAt).toBe(TEST_NOW.toISOString());
    expect(result.appointment.customerId).toBe("customer-1");
    expect(result.appointment.customerPhone).toBe("09123456789");
    expect(result.appointment.bookingSource).toBe(BookingSource.BARBER);
    expect(result.appointment.customerAccepted).toBe(false);
    expect(result.appointment.status).toBe("BOOKED");
  });

  it("requires a customer profile only when confirming", () => {
    expectDomainError(claim({ customer: null }), "PROFILE_REQUIRED");
    const rejected = unwrap(claim({ customer: null, decision: "REJECT" }));
    expect(rejected.claim.status).toBe(ClaimStatus.REJECTED);
  });

  it("never overwrites a previous claim decision", () => {
    const decided: AppointmentClaim = {
      appointmentId: "appointment-1",
      userId: "user-customer",
      status: ClaimStatus.REJECTED,
      decidedAt: TEST_NOW.toISOString(),
    };
    expectDomainError(
      claim({ existingClaims: [decided] }),
      "CLAIM_ALREADY_DECIDED",
    );
  });

  it("rejects mismatched, unverified, and already-owned appointments", () => {
    expectDomainError(
      claim({ user: makeCustomerUser({ phone: "09120000000" }) }),
      "CLAIM_INVALID",
    );
    expectDomainError(
      claim({ user: makeCustomerUser({ phoneVerified: false }) }),
      "CLAIM_INVALID",
    );
    expectDomainError(
      claim({
        appointment: { ...guestAppointment(), customerId: "customer-1" },
      }),
      "CLAIM_INVALID",
    );
  });

  it("rejecting a claim does not cancel or mutate the underlying appointment", () => {
    const appointment = guestAppointment();
    const result = unwrap(claim({ appointment, decision: "REJECT" }));
    expect(result.appointment).toEqual(appointment);
    expect(result.appointment.status).toBe("BOOKED");
  });
});

function noShow(
  overrides: Partial<Parameters<typeof markAppointmentNoShow>[0]> = {},
) {
  return markAppointmentNoShow({
    appointment: makeAppointment(),
    internalState: makeInternalState(),
    reportingBarberId: "barber-1",
    reportId: "report-1",
    customerPhoneVerified: true,
    now: at(TEST_DATE, "10:15"),
    ...overrides,
  });
}

function response(overrides: Partial<NoShowResponseInput> = {}) {
  const customerUser = makeCustomerUser();
  return respondToNoShow({
    appointment: makeAppointment({ status: "NO_SHOW" }),
    internalState: makeInternalState({
      noShowDeadline: at(TEST_DATE, "10:15").toISOString(),
    }),
    report: makeNoShowReport(),
    response: "CONFIRM_ABSENCE",
    customerUser,
    customer: makeCustomer(),
    now: at(TEST_DATE, "10:20"),
    ...overrides,
  });
}

describe("no-show policy", () => {
  it("enforces the 15-minute grace period with an inclusive deadline", () => {
    expectDomainError(
      noShow({ now: at(TEST_DATE, "10:14") }),
      "NO_SHOW_TOO_EARLY",
    );
    const result = unwrap(noShow({ now: at(TEST_DATE, "10:15") }));
    expect(result.appointment.status).toBe("NO_SHOW");
    expect(result.report.status).toBe("PENDING_CUSTOMER");
    expect(result.internalState.noShowDeadline).toBe(
      at(TEST_DATE, "10:15").toISOString(),
    );
  });

  it("does not shorten an established deadline after delay reduction or removal", () => {
    const delayed = unwrap(
      applyAppointmentDelay({
        appointment: makeAppointment(),
        internalState: makeInternalState(),
        delayMinutes: 60,
        now: TEST_NOW,
      }),
    );
    const removed = unwrap(
      removeAppointmentDelay({
        appointment: delayed.appointment,
        internalState: delayed.internalState,
        now: at(TEST_DATE, "08:05"),
      }),
    );
    expectDomainError(
      noShow({
        appointment: removed.appointment,
        internalState: removed.internalState,
        now: at(TEST_DATE, "10:30"),
      }),
      "NO_SHOW_TOO_EARLY",
    );
    const result = unwrap(
      noShow({
        appointment: removed.appointment,
        internalState: removed.internalState,
        now: at(TEST_DATE, "11:15"),
      }),
    );
    expect(result.report.status).toBe("PENDING_CUSTOMER");
    expect(result.internalState.noShowDeadline).toBe(
      at(TEST_DATE, "11:15").toISOString(),
    );
  });

  it("uses NOT_APPLICABLE for unaccepted guests and PENDING_CUSTOMER for accepted verified customers", () => {
    const guest = unwrap(
      noShow({
        appointment: makeAppointment({
          bookingSource: BookingSource.BARBER,
          customerId: null,
          customerAccepted: false,
        }),
      }),
    );
    expect(guest.report.status).toBe("NOT_APPLICABLE");
    expect(unwrap(noShow({ customerPhoneVerified: false })).report.status).toBe(
      "NOT_APPLICABLE",
    );
  });

  it("rejects reports by another barber and reports before arrival state eligibility", () => {
    expectDomainError(
      noShow({ reportingBarberId: "barber-2" }),
      "NO_SHOW_NOT_ALLOWED",
    );
    expectDomainError(
      noShow({ appointment: makeAppointment({ status: "ARRIVED" }) }),
      "APPOINTMENT_NOT_BOOKED",
    );
  });

  it("allows one response and applies a confirmed-absence penalty once", () => {
    const first = unwrap(response());
    expect(first.report.status).toBe("CUSTOMER_CONFIRMED_ABSENCE");
    expect(first.penaltyApplied).toBe(true);
    expect(first.internalState.noShowPenaltyApplied).toBe(true);
    expectDomainError(
      response({ report: first.report, internalState: first.internalState }),
      "NO_SHOW_RESPONSE_ALREADY_SUBMITTED",
    );

    const alreadyPenalized = unwrap(
      response({
        internalState: makeInternalState({ noShowPenaltyApplied: true }),
      }),
    );
    expect(alreadyPenalized.penaltyApplied).toBe(false);
    expect(alreadyPenalized.internalState.noShowPenaltyApplied).toBe(true);
  });

  it("does not apply a penalty for a dispute", () => {
    const result = unwrap(response({ response: "DISPUTE" }));
    expect(result.report.status).toBe("DISPUTED");
    expect(result.penaltyApplied).toBe(false);
    expect(result.internalState.noShowPenaltyApplied).toBe(false);
  });

  it("rejects responses from unassociated or unaccepted customers", () => {
    expectDomainError(
      response({ customerUser: null }),
      "NO_SHOW_RESPONSE_NOT_ALLOWED",
    );
    expectDomainError(
      response({ customerUser: makeCustomerUser({ phoneVerified: false }) }),
      "NO_SHOW_RESPONSE_NOT_ALLOWED",
    );
    expectDomainError(
      response({
        appointment: makeAppointment({
          status: "NO_SHOW",
          customerAccepted: false,
        }),
      }),
      "NO_SHOW_RESPONSE_NOT_ALLOWED",
    );
    expectDomainError(
      response({ report: makeNoShowReport({ status: "NOT_APPLICABLE" }) }),
      "NO_SHOW_RESPONSE_NOT_ALLOWED",
    );
  });
});

function rating(overrides: Partial<SubmitRatingInput> = {}) {
  const rater = makeCustomerUser();
  return submitAppointmentRating({
    appointment: makeAppointment({ status: "COMPLETED" }),
    internalState: makeInternalState(),
    raterType: "CUSTOMER",
    rating: 5,
    rater,
    customerUser: rater,
    customer: makeCustomer(),
    barber: makeBarber(),
    existingRatings: [],
    now: TEST_NOW,
    ...overrides,
  });
}

describe("rating policy", () => {
  it("rates a completed, verified, accepted customer appointment once", () => {
    const result = unwrap(rating({ rating: 1 }));
    expect(result.rating).toEqual({
      appointmentId: "appointment-1",
      raterType: "CUSTOMER",
      rating: 1,
      createdAt: TEST_NOW.toISOString(),
    });
    expect(result.internalState.existingCustomerRating).toBe(1);
    expect(result.internalState.customerRatingEligible).toBe(false);
  });

  it("rejects duplicate ratings from either the record list or internal state", () => {
    const existing: AppointmentRating = {
      appointmentId: "appointment-1",
      raterType: "CUSTOMER",
      rating: 4,
      createdAt: TEST_NOW.toISOString(),
    };
    expectDomainError(
      rating({ existingRatings: [existing] }),
      "DUPLICATE_RATING",
    );
    expectDomainError(
      rating({
        internalState: makeInternalState({ existingCustomerRating: 4 }),
      }),
      "DUPLICATE_RATING",
    );
  });

  it("requires COMPLETED status, verification, genuine acceptance, and explicit eligibility", () => {
    expectDomainError(
      rating({ appointment: makeAppointment({ status: "BOOKED" }) }),
      "RATING_NOT_ELIGIBLE",
    );
    expectDomainError(
      rating({ rater: makeCustomerUser({ phoneVerified: false }) }),
      "RATING_NOT_ELIGIBLE",
    );
    expectDomainError(
      rating({
        appointment: makeAppointment({
          status: "COMPLETED",
          customerAccepted: false,
        }),
      }),
      "RATING_NOT_ELIGIBLE",
    );
    expectDomainError(
      rating({
        internalState: makeInternalState({ customerRatingEligible: false }),
      }),
      "RATING_NOT_ELIGIBLE",
    );
  });

  it("does not automatically make a claimed guest eligible", () => {
    expectDomainError(
      rating({
        appointment: makeAppointment({
          status: "COMPLETED",
          bookingSource: BookingSource.BARBER,
          customerAccepted: false,
        }),
        internalState: makeInternalState({
          claimedGuest: true,
          customerRatingEligible: false,
        }),
      }),
      "RATING_NOT_ELIGIBLE",
    );
  });

  it("accepts only integer ratings from 1 through 5", () => {
    for (const invalid of [0, 6, 2.5, Number.NaN]) {
      expectDomainError(rating({ rating: invalid }), "INVALID_RATING");
    }
    expect(rating({ rating: 5 }).ok).toBe(true);
  });

  it("enforces barber ownership while allowing each side to rate once", () => {
    const barberRater = makeBarberUser();
    const barberResult = unwrap(
      rating({
        raterType: "BARBER",
        rater: barberRater,
        customerUser: makeCustomerUser(),
        barber: makeBarber(),
      }),
    );
    expect(barberResult.rating.raterType).toBe("BARBER");
    expect(barberResult.internalState.existingBarberRating).toBe(5);

    expectDomainError(
      rating({
        raterType: "BARBER",
        rater: barberRater,
        barber: makeBarber({ id: "barber-2" }),
      }),
      "RATING_NOT_ELIGIBLE",
    );

    const customerResult = unwrap(rating());
    const bothSides = unwrap(
      rating({
        raterType: "BARBER",
        rater: barberRater,
        existingRatings: [customerResult.rating],
        internalState: customerResult.internalState,
      }),
    );
    expect(bothSides.internalState.existingCustomerRating).toBe(5);
    expect(bothSides.internalState.existingBarberRating).toBe(5);
  });

  it("rejects barber ratings when the customer identity is unverified", () => {
    expectDomainError(
      rating({
        raterType: "BARBER",
        rater: makeBarberUser(),
        customerUser: makeCustomerUser({ phoneVerified: false }),
      }),
      "RATING_NOT_ELIGIBLE",
    );
  });
});
