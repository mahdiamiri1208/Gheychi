import { WEEK_DAYS, WEEK_DAY_COUNT, WeekDay } from "@/domain/weekday";
import { describe, expect, it } from "vitest";
import {
  reviewBarberApplication,
  validateBarberApplication,
  validateBlockedTime,
  validateService,
  validateWeeklySchedule,
  validateWeeklySchedules,
} from "@/domain/policies";
import {
  TEST_NOW,
  expectDomainError,
  makeAppointment,
  makeApplication,
  makeBarber,
  makeBlock,
  makeCustomerUser,
  makeSchedule,
  makeService,
  unwrap,
} from "./test-fixtures";

describe("schedule policy", () => {
  it("accepts aligned working intervals of at least 30 minutes", () => {
    expect(unwrap(validateWeeklySchedule(makeSchedule(), [])).startTime).toBe(
      "09:00",
    );
    expect(
      unwrap(
        validateWeeklySchedule(
          makeSchedule({ startTime: "09:00", endTime: "09:30" }),
          [],
        ),
      ).endTime,
    ).toBe("09:30");
  });

  it("rejects misalignment, reversed intervals, and intervals shorter than 30 minutes", () => {
    expectDomainError(
      validateWeeklySchedule(makeSchedule({ startTime: "09:15" }), []),
      "SCHEDULE_INVALID",
    );
    expectDomainError(
      validateWeeklySchedule(
        makeSchedule({ startTime: "13:00", endTime: "09:00" }),
        [],
      ),
      "SCHEDULE_INVALID",
    );
    expectDomainError(
      validateWeeklySchedule(
        makeSchedule({ startTime: "09:00", endTime: "09:00" }),
        [],
      ),
      "SCHEDULE_INVALID",
    );
  });

  it("allows inactive days to represent closure without valid hours", () => {
    const closed = makeSchedule({ active: false, startTime: "", endTime: "" });
    expect(unwrap(validateWeeklySchedule(closed, []))).toEqual(closed);
  });

  it("does not allow closing a day that still has active appointments", () => {
    expectDomainError(
      validateWeeklySchedule(makeSchedule({ active: false }), [
        makeAppointment(),
      ]),
      "SCHEDULE_CONFLICT",
    );
  });

  it("rejects schedule changes that put active appointments outside working hours", () => {
    const appointment = makeAppointment({ time: "08:30", endTime: "09:00" });
    expectDomainError(
      validateWeeklySchedule(makeSchedule(), [appointment]),
      "SCHEDULE_CONFLICT",
    );
    expectDomainError(
      validateWeeklySchedule(makeSchedule({ endTime: "10:00" }), [
        makeAppointment({ time: "10:00", endTime: "10:30" }),
      ]),
      "SCHEDULE_CONFLICT",
    );
  });

  it("ignores cancelled, no-show, and historically inactive appointments", () => {
    const appointments = [
      makeAppointment({ id: "cancelled", status: "CANCELLED" }),
      makeAppointment({ id: "no-show", status: "NO_SHOW" }),
      makeAppointment({ id: "expired", confirmationStatus: "EXPIRED" }),
      makeAppointment({ id: "pending", confirmationStatus: "PENDING" }),
    ];
    expect(
      validateWeeklySchedule(makeSchedule({ endTime: "10:00" }), appointments)
        .ok,
    ).toBe(true);
  });

  it("requires a complete canonical week owned by one barber", () => {
    const fullWeek = WEEK_DAYS.map((day) => makeSchedule({ day }));
    expect(
      unwrap(validateWeeklySchedules(fullWeek, [])).map(
        (schedule) => schedule.day,
      ),
    ).toEqual(WEEK_DAYS);
    expect(
      unwrap(validateWeeklySchedules([...fullWeek].reverse(), [])).map(
        (schedule) => schedule.day,
      ),
    ).toEqual(WEEK_DAYS);

    expectDomainError(
      validateWeeklySchedules(
        WEEK_DAYS.filter((day) => day !== WeekDay.FRIDAY).map((day) =>
          makeSchedule({ day }),
        ),
        [],
      ),
      "SCHEDULE_INVALID",
    );
    expectDomainError(
      validateWeeklySchedules(
        WEEK_DAYS.map((day) =>
          makeSchedule({
            day,
            barberId: day === WeekDay.FRIDAY ? "barber-2" : "barber-1",
          }),
        ),
        [],
      ),
      "SCHEDULE_INVALID",
    );
    expectDomainError(
      validateWeeklySchedules(
        WEEK_DAYS.map((day) =>
          makeSchedule({
            day: day === WeekDay.FRIDAY ? WeekDay.SATURDAY : day,
          }),
        ),
        [],
      ),
      "SCHEDULE_INVALID",
    );
  });

  it("rejects weekday values outside the canonical enum", () => {
    expectDomainError(
      validateWeeklySchedule(
        makeSchedule({ day: WEEK_DAY_COUNT as WeekDay }),
        [],
      ),
      "SCHEDULE_INVALID",
    );
  });
});

describe("blocked-time policy", () => {
  it("accepts aligned start/end intervals and adjacent blocks", () => {
    const block = makeBlock({ startTime: "10:00", endTime: "11:00" });
    const adjacent = makeBlock({
      id: "block-2",
      startTime: "11:00",
      endTime: "11:30",
    });
    expect(unwrap(validateBlockedTime(block, [], [adjacent]))).toEqual(block);
  });

  it("rejects invalid dates, misalignment, and non-positive intervals", () => {
    expectDomainError(
      validateBlockedTime(makeBlock({ date: "2026-02-30" }), [], []),
      "BLOCKED_TIME_INVALID",
    );
    expectDomainError(
      validateBlockedTime(makeBlock({ startTime: "10:15" }), [], []),
      "BLOCKED_TIME_INVALID",
    );
    expectDomainError(
      validateBlockedTime(
        makeBlock({ startTime: "10:30", endTime: "10:30" }),
        [],
        [],
      ),
      "BLOCKED_TIME_INVALID",
    );
  });

  it("rejects overlap with active appointments but ignores inactive ones", () => {
    expectDomainError(
      validateBlockedTime(
        makeBlock({ startTime: "10:00", endTime: "11:00" }),
        [makeAppointment()],
        [],
      ),
      "BLOCKED_TIME_CONFLICT",
    );
    expect(
      validateBlockedTime(
        makeBlock({ startTime: "10:00", endTime: "11:00" }),
        [makeAppointment({ status: "CANCELLED" })],
        [],
      ).ok,
    ).toBe(true);
  });

  it("rejects overlap with other blocks, excluding itself and allowing adjacency", () => {
    const block = makeBlock({ startTime: "10:00", endTime: "11:00" });
    const overlap = makeBlock({
      id: "block-2",
      startTime: "10:30",
      endTime: "11:30",
    });
    expectDomainError(
      validateBlockedTime(block, [], [overlap]),
      "BLOCKED_TIME_CONFLICT",
    );
    expect(validateBlockedTime(block, [], [block]).ok).toBe(true);
    const adjacent = makeBlock({
      id: "block-2",
      startTime: "09:30",
      endTime: "10:00",
    });
    expect(validateBlockedTime(block, [], [adjacent]).ok).toBe(true);
  });
});

describe("service policy", () => {
  it("accepts a named service with positive 30-minute duration and non-negative integer price", () => {
    expect(
      unwrap(validateService(makeService({ durationMinutes: 90, price: 0 })))
        .durationMinutes,
    ).toBe(90);
  });

  it("rejects empty names, invalid durations, and invalid prices", () => {
    expectDomainError(
      validateService(makeService({ name: "  " })),
      "SERVICE_INVALID",
    );
    for (const durationMinutes of [0, -30, 45, 30.5]) {
      expectDomainError(
        validateService(makeService({ durationMinutes })),
        "SERVICE_INVALID",
      );
    }
    for (const price of [-1, 1.5, Number.NaN]) {
      expectDomainError(
        validateService(makeService({ price })),
        "SERVICE_INVALID",
      );
    }
  });

  it("enforces barber ownership when an authenticated barber is supplied", () => {
    expect(validateService(makeService(), "barber-1").ok).toBe(true);
    expectDomainError(
      validateService(makeService(), "barber-2"),
      "SERVICE_BARBER_MISMATCH",
    );
  });
});

describe("barber application policy", () => {
  it("validates and normalizes a verified customer's application fields", () => {
    const result = unwrap(
      validateBarberApplication({
        user: makeCustomerUser(),
        name: "  آرایشگر جدید  ",
        workStartTime: "09:00",
        workEndTime: "18:00",
        applications: [],
        barbers: [],
      }),
    );
    expect(result).toEqual({
      userId: "user-customer",
      name: "آرایشگر جدید",
      workStartTime: "09:00",
      workEndTime: "18:00",
    });
  });

  it("rejects missing names, invalid hours, and unverified identities", () => {
    const base = {
      user: makeCustomerUser(),
      name: "آرایشگر",
      workStartTime: "09:00",
      workEndTime: "18:00",
      applications: [],
      barbers: [],
    };
    expectDomainError(
      validateBarberApplication({ ...base, name: " " }),
      "APPLICATION_INVALID",
    );
    expectDomainError(
      validateBarberApplication({ ...base, workStartTime: "09:15" }),
      "APPLICATION_INVALID",
    );
    expectDomainError(
      validateBarberApplication({ ...base, workEndTime: "08:00" }),
      "APPLICATION_INVALID",
    );
    expectDomainError(
      validateBarberApplication({
        ...base,
        user: makeCustomerUser({ phoneVerified: false }),
      }),
      "APPLICATION_INVALID",
    );
  });

  it("allows only one pending application and rejects existing barbers", () => {
    const base = {
      user: makeCustomerUser(),
      name: "آرایشگر",
      workStartTime: "09:00",
      workEndTime: "18:00",
      applications: [],
      barbers: [],
    };
    expectDomainError(
      validateBarberApplication({ ...base, applications: [makeApplication()] }),
      "APPLICATION_ALREADY_PENDING",
    );
    expectDomainError(
      validateBarberApplication({
        ...base,
        barbers: [makeBarber({ userId: "user-customer" })],
      }),
      "ALREADY_BARBER",
    );
    expectDomainError(
      validateBarberApplication({
        ...base,
        user: makeCustomerUser({ roles: ["BARBER"] }),
      }),
      "ALREADY_BARBER",
    );
    expect(
      validateBarberApplication({
        ...base,
        applications: [makeApplication({ status: "REJECTED" })],
      }).ok,
    ).toBe(true);
  });

  it("only reviews PENDING applications and requires a rejection note", () => {
    expectDomainError(
      reviewBarberApplication(
        makeApplication({ status: "APPROVED" }),
        "REJECTED",
        "رد",
        TEST_NOW,
      ),
      "APPLICATION_ALREADY_REVIEWED",
    );
    expectDomainError(
      reviewBarberApplication(makeApplication(), "REJECTED", "  ", TEST_NOW),
      "APPLICATION_INVALID",
    );
    const approved = unwrap(
      reviewBarberApplication(makeApplication(), "APPROVED", null, TEST_NOW),
    );
    expect(approved.status).toBe("APPROVED");
    expect(approved.reviewedAt).toBe(TEST_NOW.toISOString());
    const rejected = unwrap(
      reviewBarberApplication(
        makeApplication(),
        "REJECTED",
        " inadequate ",
        TEST_NOW,
      ),
    );
    expect(rejected.status).toBe("REJECTED");
    expect(rejected.reviewNote).toBe("inadequate");
  });
});
