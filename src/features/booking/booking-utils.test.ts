import { describe, expect, it, vi } from "vitest";
import { saveBookingIntent } from "@/utils/auth-intent";
import {
  buildBookingDates,
  clearIntentSafely,
  clearLastBookingId,
  createAppointmentId,
  readIntentSafely,
  readLastBookingId,
  storeLastBookingId,
} from "./booking-utils";

describe("booking utils", () => {
  it("builds fourteen inclusive Tehran booking dates", () => {
    expect(buildBookingDates("2026-11-28")).toHaveLength(14);
    expect(buildBookingDates("2026-11-28")[0]).toBe("2026-11-28");
    expect(buildBookingDates("2026-11-28")[13]).toBe("2026-12-11");
  });

  it("creates unique appointment references", () => {
    const first = createAppointmentId();
    const second = createAppointmentId();

    expect(first).toMatch(/^apt-/);
    expect(second).toMatch(/^apt-/);
    expect(first).not.toBe(second);
  });

  it("keeps the appointment reference fallback when Web Crypto is absent", () => {
    vi.stubGlobal("crypto", undefined);
    expect(createAppointmentId()).toMatch(
      /^apt-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+$/,
    );
  });

  it("falls back when Web Crypto cannot generate a UUID", () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => {
        throw new Error("UUID unavailable");
      },
    });
    expect(createAppointmentId()).toMatch(
      /^apt-[a-z0-9]+-[a-z0-9]+-[a-z0-9]+$/,
    );
  });

  it("persists and clears the last booking reference", () => {
    storeLastBookingId("apt-test");
    expect(readLastBookingId()).toBe("apt-test");

    clearLastBookingId();
    expect(readLastBookingId()).toBeNull();
  });

  it("reads and clears booking intent through safe storage helpers", () => {
    saveBookingIntent({
      barberId: "barber-1",
      serviceId: "service-1",
      date: "2026-11-29",
      time: "10:00",
    });
    expect(readIntentSafely()).toEqual({
      barberId: "barber-1",
      serviceId: "service-1",
      date: "2026-11-29",
      time: "10:00",
    });

    clearIntentSafely();
    expect(readIntentSafely()).toBeNull();
  });
});
