import { describe, expect, it } from "vitest";
import { WeekDay } from "@/domain/weekday";
import { policy } from "@/config/policy";
import type { AppointmentStatus } from "@/domain/types";
import {
  calculateAvailability,
  getAvailability,
  isActiveAppointment,
  transitionAppointment,
  type AvailabilityInput,
} from "@/domain/policies";
import {
  TEST_DATE,
  TEST_NOW,
  at,
  expectDomainError,
  makeAppointment,
  makeBlock,
  makeConfirmation,
  makeSchedule,
  unwrap,
} from "./test-fixtures";

function availability(overrides: Partial<AvailabilityInput> = {}) {
  return getAvailability({
    barberId: "barber-1",
    date: TEST_DATE,
    durationMinutes: policy.SLOT_MINUTES,
    schedules: [makeSchedule()],
    appointments: [],
    blockedTimes: [],
    now: at(TEST_DATE, "08:00"),
    ...overrides,
  });
}

describe("availability policy", () => {
  it("builds 30-minute slots inside the weekly schedule", () => {
    const result = unwrap(availability());
    expect(result.closed).toBe(false);
    expect(result.slots).toEqual([
      { startTime: "09:00", endTime: "09:30" },
      { startTime: "09:30", endTime: "10:00" },
      { startTime: "10:00", endTime: "10:30" },
      { startTime: "10:30", endTime: "11:00" },
      { startTime: "11:00", endTime: "11:30" },
      { startTime: "11:30", endTime: "12:00" },
      { startTime: "12:00", endTime: "12:30" },
      { startTime: "12:30", endTime: "13:00" },
    ]);
    expect(calculateAvailability).toBe(getAvailability);
  });

  it("requires three consecutive free slots for a 90-minute service", () => {
    const result = unwrap(
      availability({
        durationMinutes: 90,
        blockedTimes: [makeBlock({ startTime: "10:00", endTime: "10:30" })],
      }),
    );
    expect(result.slots.map((slot) => slot.startTime)).toEqual([
      "10:30",
      "11:00",
      "11:30",
    ]);
    expect(result.slots[0].endTime).toBe("12:00");
  });

  it("allows a slot adjacent to a blocked interval without overlapping it", () => {
    const result = unwrap(
      availability({
        blockedTimes: [makeBlock({ startTime: "10:30", endTime: "11:00" })],
      }),
    );
    const starts = result.slots.map((slot) => slot.startTime);
    expect(starts).toContain("10:00");
    expect(starts).not.toContain("10:30");
    expect(starts).toContain("11:00");
  });

  it("only treats BOOKED/ARRIVED with active confirmations as conflicts", () => {
    const result = unwrap(
      availability({
        appointments: [
          makeAppointment({ id: "booked", time: "10:00", endTime: "10:30" }),
          makeAppointment({
            id: "arrived",
            status: "ARRIVED",
            confirmationStatus: "CONFIRMED",
            time: "11:00",
            endTime: "11:30",
          }),
          makeAppointment({
            id: "cancelled",
            status: "CANCELLED",
            time: "12:00",
            endTime: "12:30",
          }),
          makeAppointment({
            id: "pending",
            confirmationStatus: "PENDING",
            time: "12:30",
            endTime: "13:00",
          }),
        ],
      }),
    );
    const starts = result.slots.map((slot) => slot.startTime);
    expect(starts).not.toContain("10:00");
    expect(starts).not.toContain("11:00");
    expect(starts).toContain("12:00");
    expect(starts).toContain("12:30");
  });

  it("excludes current and past slots", () => {
    const result = unwrap(availability({ now: at(TEST_DATE, "10:15") }));
    expect(result.slots[0].startTime).toBe("10:30");
    expect(result.slots.map((slot) => slot.startTime)).not.toContain("10:00");
  });

  it("returns a closed day when no active schedule exists", () => {
    expect(
      unwrap(availability({ schedules: [makeSchedule({ active: false })] })),
    ).toEqual({
      date: TEST_DATE,
      closed: true,
      slots: [],
    });
    expect(unwrap(availability({ schedules: [] })).closed).toBe(true);
  });

  it("maps Friday to its canonical closed schedule entry", () => {
    const friday = "2026-12-04";
    expect(
      unwrap(
        availability({
          date: friday,
          schedules: [makeSchedule({ day: WeekDay.FRIDAY, active: false })],
        }),
      ),
    ).toEqual({ date: friday, closed: true, slots: [] });
  });

  it("rejects schedules owned by another barber", () => {
    expectDomainError(
      availability({ schedules: [makeSchedule({ barberId: "barber-2" })] }),
      "SCHEDULE_INVALID",
    );
  });

  it("can exclude the appointment being rescheduled", () => {
    const result = unwrap(
      availability({
        appointments: [makeAppointment()],
        excludeAppointmentId: "appointment-1",
      }),
    );
    expect(result.slots.map((slot) => slot.startTime)).toContain("10:00");
  });

  it("rejects invalid durations and ambiguous active schedules", () => {
    expectDomainError(availability({ durationMinutes: 45 }), "INVALID_INPUT");
    expectDomainError(
      availability({ schedules: [makeSchedule(), makeSchedule()] }),
      "SCHEDULE_INVALID",
    );
    expectDomainError(
      availability({ schedules: [makeSchedule({ startTime: "09:15" })] }),
      "SCHEDULE_INVALID",
    );
  });
});

describe("appointment lifecycle policy", () => {
  it.each([
    ["BOOKED", "ARRIVED"],
    ["ARRIVED", "COMPLETED"],
    ["BOOKED", "CANCELLED"],
    ["BOOKED", "NO_SHOW"],
  ] as const)("allows %s to %s", (status, targetStatus) => {
    const result = unwrap(
      transitionAppointment({
        appointment: makeAppointment({ status }),
        targetStatus,
        now: TEST_NOW,
      }),
    );
    expect(result.status).toBe(targetStatus);
  });

  it("rejects shortcuts and transitions out of terminal states", () => {
    expectDomainError(
      transitionAppointment({
        appointment: makeAppointment(),
        targetStatus: "COMPLETED",
        now: at(TEST_DATE, "08:00"),
      }),
      "INVALID_TRANSITION",
    );
    expectDomainError(
      transitionAppointment({
        appointment: makeAppointment({ status: "COMPLETED" }),
        targetStatus: "ARRIVED",
        now: at(TEST_DATE, "08:00"),
      }),
      "INVALID_TRANSITION",
    );
  });

  it("allows an unexpired pending historical confirmation to arrive", () => {
    const appointment = makeAppointment({ confirmationStatus: "PENDING" });
    const result = unwrap(
      transitionAppointment({
        appointment,
        targetStatus: "ARRIVED",
        historicalConfirmation: makeConfirmation({
          expiresAt: at(TEST_DATE, "09:00").toISOString(),
        }),
        now: at(TEST_DATE, "08:00"),
      }),
    );
    expect(result.status).toBe("ARRIVED");
  });

  it("blocks arrival and completion for inactive historical confirmations", () => {
    const expired = makeConfirmation({
      expiresAt: at(TEST_DATE, "08:00").toISOString(),
    });
    expectDomainError(
      transitionAppointment({
        appointment: makeAppointment({ confirmationStatus: "PENDING" }),
        targetStatus: "ARRIVED",
        historicalConfirmation: expired,
        now: at(TEST_DATE, "08:00"),
      }),
      "APPOINTMENT_NOT_ACTIVE",
    );
    expectDomainError(
      transitionAppointment({
        appointment: makeAppointment({
          status: "ARRIVED",
          confirmationStatus: "REJECTED",
        }),
        targetStatus: "COMPLETED",
        now: at(TEST_DATE, "08:00"),
      }),
      "APPOINTMENT_NOT_ACTIVE",
    );
  });

  it("uses the exact active-appointment definition", () => {
    expect(isActiveAppointment(makeAppointment())).toBe(true);
    expect(
      isActiveAppointment(
        makeAppointment({ status: "ARRIVED", confirmationStatus: "CONFIRMED" }),
      ),
    ).toBe(true);
    expect(isActiveAppointment(makeAppointment({ status: "CANCELLED" }))).toBe(
      false,
    );
    expect(
      isActiveAppointment(makeAppointment({ confirmationStatus: "PENDING" })),
    ).toBe(false);
    expect(
      isActiveAppointment(makeAppointment({ confirmationStatus: "EXPIRED" })),
    ).toBe(false);
  });

  it("rejects an unknown target through the typed status contract", () => {
    const invalidTarget = "UNKNOWN" as AppointmentStatus;
    expectDomainError(
      transitionAppointment({
        appointment: makeAppointment(),
        targetStatus: invalidTarget,
        now: TEST_NOW,
      }),
      "INVALID_TRANSITION",
    );
  });
});
