import { describe, expect, it, vi } from "vitest";
import { DEMO_NOW, DEMO_TODAY } from "../config/app";
import {
  ConfirmationStatus,
  RaterType,
  type DemoDatabase,
  type Service,
} from "../domain/types";
import { WeekDay } from "../domain/weekday";
import { err, ok, type Result } from "../domain/result";
import { addDays, weekDayIndex } from "../utils/jalali";
import { createSeedDatabase, resetDemoData } from "../mocks/seed";
import { DEMO_IDS } from "../mocks/scenarios";
import { createRepositoryAdapter } from "./adapter";
import { createClientRepository, createMockRepositories } from "./mock";
import { createSeedRepository } from "./public-seed";

function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`Expected success, received ${result.error}`);
  return result.value;
}

describe("public seed repository", () => {
  it("exposes only public barber, service, and schedule projections", () => {
    const repository = createSeedRepository();
    const barbers = repository.listBarbers();
    const services = repository.listServices();
    const schedules = repository.listSchedules(DEMO_IDS.barbers.arman);

    expect(barbers).toHaveLength(3);
    expect(services).toHaveLength(12);
    expect(schedules).toHaveLength(7);
    expect(barbers.every((barber) => !("phone" in barber))).toBe(true);
    expect(JSON.stringify({ barbers, services, schedules })).not.toContain(
      "0912",
    );
    expect(JSON.stringify({ barbers, services, schedules })).not.toContain(
      "قرار شخصی",
    );
    expect("blockedTimes" in repository).toBe(false);
    expect("appointments" in repository).toBe(false);
    expect("database" in repository).toBe(false);

    const mutableServices = repository.listServices(
      DEMO_IDS.barbers.arman,
    ) as Service[];
    mutableServices[0].name = "تغییر آزمایشی";
    expect(repository.listServices(DEMO_IDS.barbers.arman)[0].name).toBe(
      "اصلاح مو",
    );
  });
});

describe("client mock repository", () => {
  it("clones snapshots, persists writes, and notifies subscribers", () => {
    const repository = createClientRepository();
    const listener = vi.fn();
    const unsubscribe = repository.subscribe(listener);

    const update = repository.customers.updateName(
      DEMO_IDS.customers.customer1,
      "نگار احمدی‌زاده",
    );
    expect(update.ok).toBe(true);
    expect(
      repository
        .getSnapshot()
        .customers.find(
          (customer) => customer.id === DEMO_IDS.customers.customer1,
        )?.name,
    ).toBe("نگار احمدی‌زاده");
    expect(listener).toHaveBeenCalledTimes(1);

    const leaked = repository.getSnapshot();
    leaked.customers[0].name = "تغییر خارجی";
    expect(repository.getSnapshot().customers[0].name).not.toBe("تغییر خارجی");

    unsubscribe();
    repository.customers.updateName(DEMO_IDS.customers.customer1, "نگار احمدی");
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("can bridge to an externally owned snapshot without Zustand", () => {
    let current: DemoDatabase = createSeedDatabase();
    const adapter = createRepositoryAdapter({
      getSnapshot: () => current,
      setSnapshot: (snapshot) => {
        current = snapshot;
      },
    });
    const repositories = createMockRepositories(adapter);

    expect(
      repositories.services.update(DEMO_IDS.services.armanHair, {
        price: 260_000,
      }).ok,
    ).toBe(true);
    expect(
      current.services.find(
        (service) => service.id === DEMO_IDS.services.armanHair,
      )?.price,
    ).toBe(260_000);

    adapter.replaceSnapshot(resetDemoData());
    expect(
      current.services.find(
        (service) => service.id === DEMO_IDS.services.armanHair,
      )?.price,
    ).toBe(250_000);
  });

  it("calculates schedule-aware availability and excludes blocked intervals", () => {
    const repository = createClientRepository();
    const tomorrow = addDays(DEMO_TODAY, 1);
    const availability = unwrap(
      repository.availability.getDay(
        DEMO_IDS.barbers.arman,
        tomorrow,
        30,
        DEMO_NOW,
      ),
    );
    const starts = availability.slots.map((slot) => slot.startTime);

    expect(availability.closed).toBe(false);
    expect(starts).not.toContain("11:00");
    expect(starts).not.toContain("12:00");
    expect(starts).not.toContain("12:30");
    expect(starts).toContain("11:30");

    const friday = "2026-12-04";
    expect(weekDayIndex(friday)).toBe(WeekDay.FRIDAY);
    const fridayAvailability = unwrap(
      repository.availability.getDay(
        DEMO_IDS.barbers.arman,
        friday,
        30,
        DEMO_NOW,
      ),
    );
    expect(fridayAvailability).toEqual({
      date: friday,
      closed: true,
      slots: [],
    });
  });

  it("does not count expired or rejected historical confirmations as reservations", () => {
    const repository = createClientRepository();
    const tomorrow = addDays(DEMO_TODAY, 1);
    repository.appointments.update(DEMO_IDS.appointments.upcomingBooked, {
      confirmationStatus: ConfirmationStatus.EXPIRED,
    });

    const availability = unwrap(
      repository.availability.getDay(
        DEMO_IDS.barbers.arman,
        tomorrow,
        30,
        DEMO_NOW,
      ),
    );
    expect(availability.slots.some((slot) => slot.startTime === "11:00")).toBe(
      true,
    );
  });

  it("keeps schedules keyed by barber ownership on writes and barber reordering", () => {
    const repository = createClientRepository();
    expect(
      unwrap(repository.schedules.listByBarberId(DEMO_IDS.barbers.saman))[0],
    ).toMatchObject({
      barberId: DEMO_IDS.barbers.saman,
      day: WeekDay.SATURDAY,
      startTime: "10:00",
      endTime: "17:00",
    });

    const updated = unwrap(
      repository.schedules.updateDay(DEMO_IDS.barbers.saman, WeekDay.FRIDAY, {
        barberId: DEMO_IDS.barbers.saman,
        day: WeekDay.FRIDAY,
        startTime: "18:00",
        endTime: "20:00",
        active: true,
      }),
    );
    expect(updated.active).toBe(true);
    expect(
      unwrap(
        repository.schedules.getForDay(DEMO_IDS.barbers.arman, WeekDay.FRIDAY),
      )?.active,
    ).toBe(false);
    expect(
      repository.schedules.replaceForBarber(DEMO_IDS.barbers.saman, []),
    ).toEqual(err("SCHEDULE_INVALID"));

    const reordered = repository.getSnapshot();
    reordered.barbers.reverse();
    repository.replaceSnapshot(reordered);
    expect(
      unwrap(
        repository.schedules.getForDay(
          DEMO_IDS.barbers.saman,
          WeekDay.SATURDAY,
        ),
      )?.startTime,
    ).toBe("10:00");
    expect(
      unwrap(
        repository.schedules.getForDay(
          DEMO_IDS.barbers.arman,
          WeekDay.SATURDAY,
        ),
      )?.startTime,
    ).toBe("09:00");
  });

  it("returns typed duplicate-rating and missing-entity results", () => {
    const repository = createClientRepository();
    const existing = unwrap(
      repository.ratings.get(
        DEMO_IDS.appointments.completedRated,
        RaterType.CUSTOMER,
      ),
    );
    if (!existing) throw new Error("Expected seeded customer rating");
    expect(repository.ratings.create(existing)).toEqual(
      err("DUPLICATE_RATING"),
    );
    expect(repository.barbers.getById("missing-barber")).toEqual(ok(null));
    expect(repository.customers.updateName("missing-customer", "نام")).toEqual(
      err("NOT_FOUND"),
    );
  });
});
