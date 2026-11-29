import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import {
  AppointmentStatus,
  BookingSource,
  CancellationClassification,
  ConfirmationStatus,
  WeekDay,
} from "@/domain/types";
import type { DomainErrorCode, Result } from "@/domain/result";
import { createClientRepository } from "@/repositories/mock";
import { tehranIso } from "@/test/time";
import {
  bookingOrigin,
  buildBarberDashboard,
  filterBarberAppointments,
} from "./barber-workspace.service";
import { createApplicationServices, createServiceRepositoryBundle } from ".";

const MONDAY = "2026-11-30";
const TUESDAY = "2026-12-01";
const TOMORROW = "2026-11-29";

function setup(now = tehranIso("2026-11-28", "08:00:00")) {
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

function present<T>(result: Result<T | null, DomainErrorCode>): T {
  const value = unwrap(result);
  if (value === null) throw new Error("Expected a present value");
  return value;
}

describe("barber workspace snapshot and dashboard", () => {
  it("returns only the authenticated barber's owned records", () => {
    const { services } = setup();
    const snapshot = unwrap(
      services.barberWorkspace.snapshot(DEMO_IDS.users.barberArman),
    );

    expect(snapshot.barber.id).toBe(DEMO_IDS.barbers.arman);
    expect(
      snapshot.appointments.every(
        (entry) => entry.appointment.barberId === snapshot.barber.id,
      ),
    ).toBe(true);
    expect(
      snapshot.services.every(
        (service) => service.barberId === snapshot.barber.id,
      ),
    ).toBe(true);
    expect(
      snapshot.schedules.every(
        (schedule) => schedule.barberId === snapshot.barber.id,
      ),
    ).toBe(true);
    expect(
      snapshot.blockedTimes.every(
        (block) => block.barberId === snapshot.barber.id,
      ),
    ).toBe(true);
  });

  it("distinguishes customer, manual guest, and claimed guest origins", () => {
    const { services } = setup();
    const snapshot = unwrap(
      services.barberWorkspace.snapshot(DEMO_IDS.users.barberSaman),
    );
    const byId = new Map(
      snapshot.appointments.map((entry) => [entry.appointment.id, entry]),
    );

    expect(
      bookingOrigin(byId.get(DEMO_IDS.appointments.upcomingCustomer!)!),
    ).toBe("CUSTOMER");
    expect(bookingOrigin(byId.get(DEMO_IDS.appointments.unclaimedGuest)!)).toBe(
      "MANUAL_GUEST",
    );
    expect(bookingOrigin(byId.get(DEMO_IDS.appointments.claimedGuest)!)).toBe(
      "CLAIMED_GUEST",
    );
  });

  it("computes operational counts, timeline, next appointment, hours and delays", () => {
    const { services } = setup();
    const snapshot = unwrap(
      services.barberWorkspace.snapshot(DEMO_IDS.users.barberArman),
    );
    const dashboard = buildBarberDashboard(
      snapshot,
      new Date(tehranIso("2026-11-28", "10:00:00")),
    );

    expect(dashboard.today).toBe("2026-11-28");
    expect(
      dashboard.todayAppointments.map((entry) => entry.appointment.id),
    ).toContain(DEMO_IDS.appointments.delayedArrived);
    expect(dashboard.nextAppointment?.appointment.id).toBe(
      DEMO_IDS.appointments.upcomingBooked,
    );
    expect(dashboard.todaySchedule).toMatchObject({
      startTime: "09:00",
      endTime: "18:00",
    });
    expect(dashboard.delayedAppointments[0]?.appointment.id).toBe(
      DEMO_IDS.appointments.delayedArrived,
    );
    expect(dashboard.completedCount).toBeGreaterThan(0);
    expect(dashboard.cancelledCount).toBeGreaterThan(0);
    expect(dashboard.noShowCount).toBeGreaterThan(0);
  });
});

describe("manual guest booking and lifecycle ownership", () => {
  it("creates a guest-only booking without linking a matching customer phone", () => {
    const { services } = setup();
    const appointment = unwrap(
      services.appointments.bookGuest({
        id: "apt-manual-test",
        barberId: DEMO_IDS.barbers.arman,
        barberUserId: DEMO_IDS.users.barberArman,
        serviceId: DEMO_IDS.services.armanHair,
        guestName: "مهمان آزمایشی",
        guestPhone: "09121000001",
        date: MONDAY,
        time: "10:00",
      }),
    );

    expect(appointment).toMatchObject({
      status: AppointmentStatus.BOOKED,
      bookingSource: BookingSource.BARBER,
      confirmationStatus: ConfirmationStatus.NOT_REQUIRED,
      customerAccepted: false,
      customerId: null,
      guestName: "مهمان آزمایشی",
      guestPhone: "09121000001",
    });
  });

  it("denies manual booking for another barber and invalid guest phones", () => {
    const { services } = setup();
    expect(
      services.appointments.bookGuest({
        id: "apt-wrong-owner",
        barberId: DEMO_IDS.barbers.arman,
        barberUserId: DEMO_IDS.users.barberSaman,
        serviceId: DEMO_IDS.services.armanHair,
        guestName: "مهمان",
        guestPhone: null,
        date: MONDAY,
        time: "10:00",
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.appointments.bookGuest({
        id: "apt-invalid-phone",
        barberId: DEMO_IDS.barbers.arman,
        barberUserId: DEMO_IDS.users.barberArman,
        serviceId: DEMO_IDS.services.armanHair,
        guestName: "مهمان",
        guestPhone: "123",
        date: MONDAY,
        time: "10:00",
      }),
    ).toEqual({ ok: false, error: "INVALID_PHONE" });
  });

  it("enforces owned ARRIVED and COMPLETED transitions and rejects repeats", () => {
    const { client, services } = setup();
    const id = DEMO_IDS.appointments.upcomingBooked;

    expect(
      services.appointmentLifecycle.markArrived(
        id,
        undefined,
        DEMO_IDS.barbers.saman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(present(client.appointments.getById(id)).status).toBe(
      AppointmentStatus.BOOKED,
    );

    expect(
      unwrap(
        services.appointmentLifecycle.markArrived(
          id,
          undefined,
          DEMO_IDS.barbers.arman,
        ),
      ).status,
    ).toBe(AppointmentStatus.ARRIVED);
    expect(
      unwrap(services.appointmentLifecycle.complete(id, DEMO_IDS.barbers.arman))
        .status,
    ).toBe(AppointmentStatus.COMPLETED);
    expect(
      services.appointmentLifecycle.complete(id, DEMO_IDS.barbers.arman),
    ).toEqual({ ok: false, error: "INVALID_TRANSITION" });
  });

  it("validates barber cancellation reasons and preserves them for the customer", () => {
    const { services } = setup();
    const id = DEMO_IDS.appointments.upcomingBooked;
    const input = {
      appointmentId: id,
      actor: "BARBER" as const,
      barberId: DEMO_IDS.barbers.arman,
    };

    expect(
      services.appointmentCancellation.cancel({ ...input, reason: " " }),
    ).toEqual({
      ok: false,
      error: "CANCELLATION_REASON_REQUIRED",
    });
    expect(
      services.appointmentCancellation.cancel({
        ...input,
        reason: "x".repeat(256),
      }),
    ).toEqual({ ok: false, error: "CANCELLATION_REASON_TOO_LONG" });
    expect(
      services.appointmentCancellation.cancel({
        ...input,
        barberId: DEMO_IDS.barbers.saman,
        reason: "دلیل معتبر",
      }),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });

    const cancelled = unwrap(
      services.appointmentCancellation.cancel({
        ...input,
        reason: "تغییر برنامه سالن",
      }),
    );
    expect(cancelled).toMatchObject({
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.BARBER_REQUEST,
      cancellationNote: "تغییر برنامه سالن",
    });
    const customerAppointments = unwrap(
      services.appointments.listByCustomerId(DEMO_IDS.customers.customer1),
    );
    expect(
      customerAppointments.find((appointment) => appointment.id === id)
        ?.cancellationNote,
    ).toBe("تغییر برنامه سالن");
  });
});

describe("cross-workspace customer booking consistency", () => {
  it("appears in barber dashboard, list and calendar availability with CUSTOMER origin", () => {
    const { services, setNow } = setup(tehranIso("2026-11-30", "08:00:00"));
    const booked = unwrap(
      services.appointments.bookCustomer({
        id: "apt-cross-workspace",
        barberId: DEMO_IDS.barbers.arman,
        serviceId: DEMO_IDS.services.armanStyle,
        customerId: DEMO_IDS.customers.customer1,
        date: MONDAY,
        time: "10:00",
      }),
    );
    const snapshot = unwrap(
      services.barberWorkspace.snapshot(DEMO_IDS.users.barberArman),
    );
    const entry = snapshot.appointments.find(
      (candidate) => candidate.appointment.id === booked.id,
    );
    expect(entry).toBeDefined();
    expect(bookingOrigin(entry!)).toBe("CUSTOMER");

    const dashboard = buildBarberDashboard(
      snapshot,
      new Date(tehranIso("2026-11-30", "08:00:00")),
    );
    expect(
      dashboard.todayAppointments.some(
        (candidate) => candidate.appointment.id === booked.id,
      ),
    ).toBe(true);
    expect(
      dashboard.upcomingAppointments.some(
        (candidate) => candidate.appointment.id === booked.id,
      ),
    ).toBe(true);
    expect(
      filterBarberAppointments(snapshot.appointments, {
        source: "CUSTOMER",
      }).some((candidate) => candidate.appointment.id === booked.id),
    ).toBe(true);
    const availability = unwrap(
      services.availability.getDay({
        barberId: DEMO_IDS.barbers.arman,
        date: MONDAY,
        durationMinutes: 60,
      }),
    );
    expect(availability.slots.some((slot) => slot.startTime === "10:00")).toBe(
      false,
    );
    expect(
      unwrap(
        services.appointments.listByCustomerId(DEMO_IDS.customers.customer1),
      ).some((appointment) => appointment.id === booked.id),
    ).toBe(true);
    setNow(tehranIso("2026-11-30", "08:01:00"));
  });
});

describe("service catalog management", () => {
  it("creates, edits and deletes an unlinked service with validation", () => {
    const { services } = setup();
    const created = unwrap(
      services.services.create({
        barberId: DEMO_IDS.barbers.arman,
        service: {
          id: "svc-new-test",
          barberId: DEMO_IDS.barbers.arman,
          name: "خدمت تازه",
          durationMinutes: 90,
          price: 350_000,
        },
      }),
    );
    expect(created.durationMinutes).toBe(90);
    expect(
      unwrap(
        services.services.update({
          serviceId: created.id,
          barberId: DEMO_IDS.barbers.arman,
          patch: { name: "خدمت ویرایش‌شده", price: 360_000 },
        }),
      ).price,
    ).toBe(360_000);
    expect(
      services.services.delete(created.id, DEMO_IDS.barbers.arman),
    ).toEqual({ ok: true, value: true });
    expect(
      services.services.create({
        barberId: DEMO_IDS.barbers.arman,
        service: { ...created, id: "svc-invalid-test", durationMinutes: 45 },
      }),
    ).toEqual({ ok: false, error: "SERVICE_INVALID" });
  });

  it("simulates linked-service conflicts and repository ownership denial", () => {
    const { client, services } = setup();
    expect(
      services.services.update({
        serviceId: DEMO_IDS.services.armanHair,
        barberId: DEMO_IDS.barbers.arman,
        patch: { price: 300_000 },
      }),
    ).toEqual({ ok: false, error: "SCHEDULE_CONFLICT" });
    expect(
      services.services.delete(
        DEMO_IDS.services.armanHair,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "SCHEDULE_CONFLICT" });
    expect(
      client.services.getById(
        DEMO_IDS.services.samanHair,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      client.services.delete(
        DEMO_IDS.services.samanHair,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
  });
});

describe("weekly schedule service", () => {
  it("lists conflicts and refuses to close a day with an active appointment", () => {
    const { services } = setup();
    const schedules = unwrap(
      services.schedules.listByBarberId(DEMO_IDS.barbers.arman),
    );
    const next = schedules.map((schedule) =>
      schedule.day === WeekDay.SATURDAY
        ? { ...schedule, active: false }
        : schedule,
    );
    const conflicts = unwrap(
      services.schedules.findConflicts({
        barberId: DEMO_IDS.barbers.arman,
        schedules: next,
      }),
    );
    expect(conflicts.map((appointment) => appointment.id)).toContain(
      DEMO_IDS.appointments.delayedArrived,
    );
    expect(
      services.schedules.replace({
        barberId: DEMO_IDS.barbers.arman,
        schedules: next,
      }),
    ).toEqual({ ok: false, error: "SCHEDULE_CONFLICT" });
  });

  it("validates aligned hours and removes public availability after a valid closure", () => {
    const { services } = setup();
    const schedules = unwrap(
      services.schedules.listByBarberId(DEMO_IDS.barbers.arman),
    );
    const invalid = schedules.map((schedule) =>
      schedule.day === WeekDay.SATURDAY
        ? { ...schedule, startTime: "09:15" }
        : schedule,
    );
    expect(
      services.schedules.replace({
        barberId: DEMO_IDS.barbers.arman,
        schedules: invalid,
      }),
    ).toEqual({ ok: false, error: "SCHEDULE_INVALID" });

    const next = schedules.map((schedule) =>
      schedule.day === WeekDay.TUESDAY
        ? { ...schedule, active: false }
        : schedule,
    );
    expect(
      services.schedules.replace({
        barberId: DEMO_IDS.barbers.arman,
        schedules: next,
      }).ok,
    ).toBe(true);
    expect(
      unwrap(
        services.availability.getDay({
          barberId: DEMO_IDS.barbers.arman,
          date: TUESDAY,
          durationMinutes: 30,
        }),
      ),
    ).toEqual({ date: TUESDAY, closed: true, slots: [] });
  });
});

describe("blocked-time service", () => {
  it("creates, updates and deletes owned intervals and excludes them from availability", () => {
    const { services } = setup();
    const created = unwrap(
      services.blockedTimes.create({
        barberId: DEMO_IDS.barbers.arman,
        blockedTime: {
          id: "block-new-test",
          barberId: DEMO_IDS.barbers.arman,
          date: TOMORROW,
          startTime: "13:00",
          endTime: "13:30",
          reason: "دلیل خصوصی",
        },
      }),
    );
    const availability = unwrap(
      services.availability.getDay({
        barberId: DEMO_IDS.barbers.arman,
        date: TOMORROW,
        durationMinutes: 30,
      }),
    );
    expect(availability.slots.some((slot) => slot.startTime === "13:00")).toBe(
      false,
    );
    expect(JSON.stringify(availability)).not.toContain("دلیل خصوصی");
    expect(
      unwrap(
        services.blockedTimes.update({
          blockedTimeId: created.id,
          barberId: DEMO_IDS.barbers.arman,
          patch: { startTime: "13:30", endTime: "14:00", reason: null },
        }),
      ).reason,
    ).toBeNull();
    expect(
      services.blockedTimes.delete(created.id, DEMO_IDS.barbers.arman),
    ).toEqual({ ok: true, value: true });
  });

  it("rejects appointment, block and ownership conflicts", () => {
    const { client, services } = setup();
    const base = {
      barberId: DEMO_IDS.barbers.arman,
      date: TOMORROW,
      reason: null,
    };
    expect(
      services.blockedTimes.create({
        barberId: DEMO_IDS.barbers.arman,
        blockedTime: {
          ...base,
          id: "block-appointment-conflict",
          startTime: "11:00",
          endTime: "11:30",
        },
      }),
    ).toEqual({ ok: false, error: "BLOCKED_TIME_CONFLICT" });
    expect(
      services.blockedTimes.create({
        barberId: DEMO_IDS.barbers.arman,
        blockedTime: {
          ...base,
          id: "block-block-conflict",
          startTime: "12:15",
          endTime: "12:45",
        },
      }),
    ).toEqual({ ok: false, error: "BLOCKED_TIME_INVALID" });
    expect(
      services.blockedTimes.create({
        barberId: DEMO_IDS.barbers.arman,
        blockedTime: {
          ...base,
          id: "block-block-conflict",
          startTime: "12:30",
          endTime: "13:00",
        },
      }),
    ).toEqual({ ok: false, error: "BLOCKED_TIME_CONFLICT" });
    expect(
      client.blockedTimes.getById(
        DEMO_IDS.blockedTimes.samanBreak,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      services.blockedTimes.delete(
        DEMO_IDS.blockedTimes.samanBreak,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
  });

  it("validates a bulk collection before persisting any interval", () => {
    const { client, services } = setup();
    const before = present(client.blockedTimes.list()).length;
    expect(
      services.blockedTimes.createMany(DEMO_IDS.barbers.arman, [
        {
          id: "block-bulk-1",
          barberId: DEMO_IDS.barbers.arman,
          date: TOMORROW,
          startTime: "15:00",
          endTime: "16:00",
          reason: null,
        },
        {
          id: "block-bulk-2",
          barberId: DEMO_IDS.barbers.arman,
          date: TOMORROW,
          startTime: "15:30",
          endTime: "16:00",
          reason: null,
        },
      ]),
    ).toEqual({ ok: false, error: "BLOCKED_TIME_CONFLICT" });
    expect(present(client.blockedTimes.list())).toHaveLength(before);

    const created = unwrap(
      services.blockedTimes.createMany(DEMO_IDS.barbers.arman, [
        {
          id: "block-bulk-3",
          barberId: DEMO_IDS.barbers.arman,
          date: TOMORROW,
          startTime: "15:00",
          endTime: "15:30",
          reason: null,
        },
        {
          id: "block-bulk-4",
          barberId: DEMO_IDS.barbers.arman,
          date: TOMORROW,
          startTime: "15:30",
          endTime: "16:00",
          reason: "گروهی",
        },
      ]),
    );
    expect(created).toHaveLength(2);
  });
});

describe("repository-level appointment ownership", () => {
  it("denies cross-barber appointment reads and writes", () => {
    const { client } = setup();
    expect(
      client.appointments.getById(
        DEMO_IDS.appointments.upcomingCustomer,
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
    expect(
      client.appointments.update(
        DEMO_IDS.appointments.upcomingCustomer,
        { status: AppointmentStatus.ARRIVED },
        DEMO_IDS.barbers.arman,
      ),
    ).toEqual({ ok: false, error: "ACCESS_DENIED" });
  });
});
