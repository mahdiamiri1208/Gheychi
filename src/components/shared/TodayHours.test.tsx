import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { tehranIso } from "@/test/time";
import { BarberCard } from "./cards/BarberAndServiceCards";
import { TodayHours } from "./TodayHours";

const schedule = createSeedDatabase().schedules.filter(
  (entry) => entry.barberId === DEMO_IDS.barbers.arman,
);

beforeEach(() => {
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(tehranIso("2026-11-29", "10:00:00"));
});

afterEach(cleanup);

describe("TodayHours", () => {
  it("refines the server label from the weekly schedule and simulated clock", async () => {
    render(
      <TodayHours
        barberId={DEMO_IDS.barbers.arman}
        initialSchedule={schedule}
        initialLabel="امروز ۰۹:۰۰ تا ۱۸:۰۰"
      />,
    );

    expect(screen.getByText("امروز ۰۹:۰۰ تا ۱۸:۰۰")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText("امروز ۰۹:۳۰ تا ۱۸:۳۰")).toBeInTheDocument(),
    );
  });

  it("recomputes the hydrated label when the simulated clock advances one day", async () => {
    render(
      <TodayHours
        barberId={DEMO_IDS.barbers.arman}
        initialSchedule={schedule}
        initialLabel="امروز ۰۹:۰۰ تا ۱۸:۰۰"
      />,
    );

    await waitFor(() =>
      expect(screen.getByText("امروز ۰۹:۳۰ تا ۱۸:۳۰")).toBeInTheDocument(),
    );

    act(() => useClockStore.getState().advanceMinutes(24 * 60));

    await waitFor(() =>
      expect(screen.getByText("امروز ۱۰:۰۰ تا ۱۹:۰۰")).toBeInTheDocument(),
    );
  });
});

describe("BarberCard hours", () => {
  it("does not fall back to barber default working hours", () => {
    render(
      <BarberCard
        barber={{
          id: DEMO_IDS.barbers.arman,
          name: "آرمان نیک‌روش",
          workStartTime: "09:00",
          workEndTime: "18:00",
        }}
      />,
    );

    expect(screen.queryByText(/۰۹:۰۰.*۱۸:۰۰/)).toBeNull();
  });
});
