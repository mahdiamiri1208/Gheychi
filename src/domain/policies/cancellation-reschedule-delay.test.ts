import { describe, expect, it } from "vitest";
import { policy } from "@/config/policy";
import {
  applyAppointmentDelay,
  cancelAppointment,
  classifyCancellation,
  removeAppointmentDelay,
  rescheduleAppointment,
  type RescheduleInput,
} from "@/domain/policies";
import {
  TEST_DATE,
  TEST_NOW,
  at,
  expectDomainError,
  makeAppointment,
  makeInternalState,
  unwrap,
} from "./test-fixtures";

describe("cancellation policy", () => {
  it("classifies exactly 120 minutes as early and 119/121 minutes on the correct sides", () => {
    const appointment = makeAppointment();
    expect(
      unwrap(
        classifyCancellation({
          appointment,
          actor: "CUSTOMER",
          now: at(TEST_DATE, "08:00"),
        }),
      ),
    ).toBe("CUSTOMER_EARLY");
    expect(
      unwrap(
        classifyCancellation({
          appointment,
          actor: "CUSTOMER",
          now: at(TEST_DATE, "07:59"),
        }),
      ),
    ).toBe("CUSTOMER_EARLY");
    expect(
      unwrap(
        classifyCancellation({
          appointment,
          actor: "CUSTOMER",
          now: at(TEST_DATE, "08:01"),
        }),
      ),
    ).toBe("CUSTOMER_LATE");
  });

  it("classifies an eligible customer cancellation with a delay remedy as BARBER_DELAY", () => {
    const result = unwrap(
      cancelAppointment({
        appointment: makeAppointment(),
        actor: "CUSTOMER",
        now: at(TEST_DATE, "09:30"),
        barberDelayRemedyAvailable: true,
      }),
    );
    expect(result.classification).toBe("BARBER_DELAY");
    expect(result.appointment.status).toBe("CANCELLED");
    expect(result.appointment.cancellationReason).toBe("BARBER_DELAY");
  });

  it("requires a non-empty barber reason and enforces the 255-character limit", () => {
    expectDomainError(
      cancelAppointment({
        appointment: makeAppointment(),
        actor: "BARBER",
        now: TEST_NOW,
        reason: "  ",
      }),
      "CANCELLATION_REASON_REQUIRED",
    );
    expectDomainError(
      cancelAppointment({
        appointment: makeAppointment(),
        actor: "BARBER",
        now: TEST_NOW,
        reason: "x".repeat(policy.MAX_CANCELLATION_REASON_LENGTH + 1),
      }),
      "CANCELLATION_REASON_TOO_LONG",
    );

    const reason = "x".repeat(policy.MAX_CANCELLATION_REASON_LENGTH);
    const result = unwrap(
      cancelAppointment({
        appointment: makeAppointment(),
        actor: "BARBER",
        now: TEST_NOW,
        reason,
      }),
    );
    expect(result.classification).toBe("BARBER_REQUEST");
    expect(result.appointment.cancellationNote).toBe(reason);
  });

  it("only cancels BOOKED appointments", () => {
    expectDomainError(
      cancelAppointment({
        appointment: makeAppointment({ status: "ARRIVED" }),
        actor: "CUSTOMER",
        now: TEST_NOW,
      }),
      "APPOINTMENT_NOT_BOOKED",
    );
  });
});

function reschedule(overrides: Partial<RescheduleInput> = {}) {
  return rescheduleAppointment({
    appointment: makeAppointment(),
    internalState: makeInternalState(),
    request: {
      appointmentId: "appointment-1",
      barberId: "barber-1",
      serviceId: "service-1",
      date: "2026-11-29",
      time: "10:00",
    },
    now: at(TEST_DATE, "08:00"),
    ...overrides,
  });
}

describe("reschedule policy", () => {
  it("allows the inclusive 120-minute cutoff and consumes one allowance", () => {
    const result = unwrap(reschedule({ now: at(TEST_DATE, "08:00") }));
    expect(result.consumesAllowance).toBe(true);
    expect(result.usesDelayRemedy).toBe(false);
    expect(result.internalState.rescheduleAllowanceRemaining).toBe(0);
    expect(result.internalState.rescheduleAvailable).toBe(false);
    expect(result.appointment.date).toBe("2026-11-29");
    expect(result.appointment.endTime).toBe("10:30");
  });

  it("allows 121 minutes and rejects 119 minutes", () => {
    expect(reschedule({ now: at(TEST_DATE, "07:59") }).ok).toBe(true);
    expectDomainError(
      reschedule({ now: at(TEST_DATE, "08:01") }),
      "RESCHEDULE_CUTOFF_PASSED",
    );
  });

  it("rejects an exhausted normal allowance", () => {
    expectDomainError(
      reschedule({
        internalState: makeInternalState({ rescheduleAllowanceRemaining: 0 }),
      }),
      "RESCHEDULE_ALLOWANCE_EXHAUSTED",
    );
  });

  it("lets a delay remedy bypass cutoff, eligibility, and allowance without consuming allowance", () => {
    const result = unwrap(
      reschedule({
        now: at(TEST_DATE, "09:30"),
        internalState: makeInternalState({
          rescheduleAvailable: false,
          rescheduleAllowanceRemaining: 0,
          barberDelayRemedyAvailable: true,
        }),
      }),
    );
    expect(result.usesDelayRemedy).toBe(true);
    expect(result.consumesAllowance).toBe(false);
    expect(result.internalState.rescheduleAllowanceRemaining).toBe(0);
    expect(result.internalState.barberDelayRemedyAvailable).toBe(false);
  });

  it("does not normally make a claimed guest eligible", () => {
    expectDomainError(
      reschedule({ internalState: makeInternalState({ claimedGuest: true }) }),
      "RESCHEDULE_NOT_ALLOWED",
    );
    expect(
      reschedule({
        internalState: makeInternalState({
          claimedGuest: true,
          barberDelayRemedyAvailable: true,
        }),
      }).ok,
    ).toBe(true);
  });

  it("keeps appointment, barber, and service identity unchanged", () => {
    const result = unwrap(reschedule());
    expect(result.appointment.id).toBe("appointment-1");
    expect(result.appointment.barberId).toBe("barber-1");
    expect(result.appointment.serviceId).toBe("service-1");
    expect(result.appointment.bookingSource).toBe("CUSTOMER");
  });

  it("rejects attempts to change immutable identity fields", () => {
    const baseRequest = {
      appointmentId: "appointment-1",
      barberId: "barber-1",
      serviceId: "service-1",
      date: "2026-11-29",
      time: "10:00",
    };
    expectDomainError(
      reschedule({ request: { ...baseRequest, appointmentId: "other" } }),
      "INVALID_INPUT",
    );
    expectDomainError(
      reschedule({ request: { ...baseRequest, barberId: "other" } }),
      "INVALID_INPUT",
    );
    expectDomainError(
      reschedule({ request: { ...baseRequest, serviceId: "other" } }),
      "INVALID_INPUT",
    );
  });

  it("rejects non-BOOKED, past, and misaligned targets", () => {
    expectDomainError(
      reschedule({ appointment: makeAppointment({ status: "ARRIVED" }) }),
      "APPOINTMENT_NOT_BOOKED",
    );
    expectDomainError(
      reschedule({
        request: {
          appointmentId: "appointment-1",
          barberId: "barber-1",
          serviceId: "service-1",
          date: TEST_DATE,
          time: "10:15",
        },
      }),
      "INVALID_INPUT",
    );
    expectDomainError(
      reschedule({
        now: at(TEST_DATE, "10:00"),
        request: {
          appointmentId: "appointment-1",
          barberId: "barber-1",
          serviceId: "service-1",
          date: TEST_DATE,
          time: "10:00",
        },
        internalState: makeInternalState({ barberDelayRemedyAvailable: true }),
      }),
      "APPOINTMENT_PAST",
    );
  });
});

describe("delay policy", () => {
  it("announces a positive integer delay from the original start", () => {
    const result = unwrap(
      applyAppointmentDelay({
        appointment: makeAppointment(),
        internalState: makeInternalState(),
        delayMinutes: 45,
        now: TEST_NOW,
      }),
    );
    expect(result.appointment.time).toBe("10:00");
    expect(result.appointment.endTime).toBe("10:30");
    expect(result.appointment.delayMinutes).toBe(45);
    expect(result.appointment.expectedArrivalTime).toBe("10:45");
    expect(result.historyEntry.action).toBe("ANNOUNCED");
    expect(result.internalState.maximumAnnouncedDelay).toBe(45);
    expect(result.internalState.barberDelayRemedyAvailable).toBe(true);
    expect(result.internalState.rescheduleAvailable).toBe(true);
    expect(result.internalState.noShowDeadline).toBe(
      at(TEST_DATE, "11:00").toISOString(),
    );
  });

  it("preserves maximum delay, remedy, history, and deadline when reduced or removed", () => {
    const announced = unwrap(
      applyAppointmentDelay({
        appointment: makeAppointment(),
        internalState: makeInternalState(),
        delayMinutes: 60,
        now: TEST_NOW,
      }),
    );
    const reduced = unwrap(
      applyAppointmentDelay({
        appointment: announced.appointment,
        internalState: announced.internalState,
        delayMinutes: 30,
        now: at(TEST_DATE, "08:05"),
      }),
    );
    expect(reduced.historyEntry.action).toBe("UPDATED");
    expect(reduced.appointment.expectedArrivalTime).toBe("10:30");
    expect(reduced.internalState.maximumAnnouncedDelay).toBe(60);
    expect(reduced.internalState.noShowDeadline).toBe(
      at(TEST_DATE, "11:15").toISOString(),
    );

    const removed = unwrap(
      removeAppointmentDelay({
        appointment: reduced.appointment,
        internalState: reduced.internalState,
        now: at(TEST_DATE, "08:10"),
      }),
    );
    expect(removed.appointment.delayMinutes).toBe(0);
    expect(removed.appointment.expectedArrivalTime).toBeNull();
    expect(removed.historyEntry.action).toBe("REMOVED");
    expect(removed.internalState.maximumAnnouncedDelay).toBe(60);
    expect(removed.internalState.barberDelayRemedyAvailable).toBe(true);
    expect(removed.internalState.noShowDeadline).toBe(
      at(TEST_DATE, "11:15").toISOString(),
    );
    expect(
      removed.internalState.delayHistory.map((entry) => entry.action),
    ).toEqual(["ANNOUNCED", "UPDATED", "REMOVED"]);
  });

  it("rejects zero, negative, fractional, and non-booked delays", () => {
    for (const delayMinutes of [0, -1, 1.5]) {
      expectDomainError(
        applyAppointmentDelay({
          appointment: makeAppointment(),
          internalState: makeInternalState(),
          delayMinutes,
          now: TEST_NOW,
        }),
        "INVALID_DELAY",
      );
    }
    expectDomainError(
      applyAppointmentDelay({
        appointment: makeAppointment({ status: "ARRIVED" }),
        internalState: makeInternalState(),
        delayMinutes: 10,
        now: TEST_NOW,
      }),
      "DELAY_NOT_ALLOWED",
    );
  });
});
