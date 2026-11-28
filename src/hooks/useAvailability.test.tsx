import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { addDays } from "@/utils/jalali";
import { useAvailability } from "./useAvailability";

const tomorrow = addDays("2026-11-28", 1);

beforeEach(() => {
  useDemoDatabaseStore.getState().resetDatabase();
  useClockStore.getState().jumpToDemo();
});

describe("useAvailability", () => {
  it("removes a booked slot immediately and respects a longer service", () => {
    const { result, rerender } = renderHook(
      ({ duration }) =>
        useAvailability({
          barberId: DEMO_IDS.barbers.arman,
          date: tomorrow,
          durationMinutes: duration,
        }),
      { initialProps: { duration: 30 } },
    );

    const slot = result.current.day?.slots.find(
      (entry) => entry.startTime === "09:30",
    );
    expect(slot).toEqual({ startTime: "09:30", endTime: "10:00" });

    act(() => {
      const booking = services.appointments.bookCustomer({
        id: "apt-availability-test",
        barberId: DEMO_IDS.barbers.arman,
        serviceId: DEMO_IDS.services.armanHair,
        customerId: DEMO_IDS.customers.customer1,
        date: tomorrow,
        time: "09:30",
      });
      expect(booking.ok).toBe(true);
    });

    expect(
      result.current.day?.slots.some((entry) => entry.startTime === "09:30"),
    ).toBe(false);

    rerender({ duration: 60 });
    expect(
      result.current.day?.slots.some((entry) => entry.startTime === "09:30"),
    ).toBe(false);
    expect(
      result.current.day?.slots.some((entry) => entry.startTime === "10:00"),
    ).toBe(true);
  });

  it("reacts to seeded blocked-time changes", () => {
    const { result } = renderHook(() =>
      useAvailability({
        barberId: DEMO_IDS.barbers.arman,
        date: tomorrow,
        durationMinutes: 30,
      }),
    );

    expect(
      result.current.day?.slots.some((entry) => entry.startTime === "13:30"),
    ).toBe(true);

    act(() => {
      const database = structuredClone(
        useDemoDatabaseStore.getState().database,
      );
      database.blockedTimes.push({
        id: "block-availability-test",
        barberId: DEMO_IDS.barbers.arman,
        date: tomorrow,
        startTime: "13:30",
        endTime: "14:00",
        reason: "private",
      });
      useDemoDatabaseStore.getState().replaceDatabase(database);
    });

    expect(
      result.current.day?.slots.some((entry) => entry.startTime === "13:30"),
    ).toBe(false);
  });

  it("returns the domain closed-day state", () => {
    const friday = addDays("2026-11-28", 6);
    const { result } = renderHook(() =>
      useAvailability({
        barberId: DEMO_IDS.barbers.arman,
        date: friday,
        durationMinutes: 30,
      }),
    );

    expect(result.current).toEqual({
      day: { date: friday, closed: true, slots: [] },
      error: null,
    });
  });
});
