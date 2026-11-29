import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { tehranIso } from "@/test/time";
import { BarberCalendarView } from "./BarberCalendarView";
import { BarberWorkspaceProvider } from "./BarberWorkspaceProvider";

function renderCalendar() {
  return render(
    <BarberWorkspaceProvider>
      <BarberCalendarView />
    </BarberWorkspaceProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, "BARBER");
});

afterEach(cleanup);

describe("BarberCalendarView", () => {
  it("renders a 90-minute appointment as one continuous three-slot block", async () => {
    useClockStore.getState().setNow(tehranIso("2026-11-30", "08:00:00"));
    const service = services.services.create({
      barberId: DEMO_IDS.barbers.arman,
      service: {
        id: "svc-calendar-90",
        barberId: DEMO_IDS.barbers.arman,
        name: "خدمت ۹۰ دقیقه‌ای",
        durationMinutes: 90,
        price: 400_000,
      },
    });
    expect(service.ok).toBe(true);
    expect(
      services.appointments.bookGuest({
        id: "apt-calendar-90",
        barberId: DEMO_IDS.barbers.arman,
        barberUserId: DEMO_IDS.users.barberArman,
        serviceId: "svc-calendar-90",
        guestName: "مهمان نوددقیقه‌ای",
        guestPhone: null,
        date: "2026-11-30",
        time: "10:00",
      }).ok,
    ).toBe(true);

    renderCalendar();

    const block = await screen.findByTestId("appointment-calendar-block");
    expect(block).toHaveAttribute("data-duration-minutes", "90");
    expect(block.style.gridRow).toBe("1 / span 3");
    expect(screen.getAllByTestId("appointment-calendar-block")).toHaveLength(1);
  });

  it("renders the closed-day state", async () => {
    useClockStore.getState().setNow(tehranIso("2026-12-04", "08:00:00"));
    renderCalendar();

    expect(
      await screen.findByText("آرایشگر در این روز تعطیل است"),
    ).toBeInTheDocument();
    expect(screen.queryByTestId("daily-calendar-grid")).toBeNull();
  });

  it("renders the fully-booked state when appointments and blocks fill the interval", async () => {
    useClockStore.getState().setNow(tehranIso("2026-11-30", "08:00:00"));
    const schedules = services.schedules.listByBarberId(DEMO_IDS.barbers.arman);
    expect(schedules.ok).toBe(true);
    if (!schedules.ok) return;
    expect(
      services.schedules.replace({
        barberId: DEMO_IDS.barbers.arman,
        schedules: schedules.value.map((schedule) =>
          schedule.day === 2
            ? { ...schedule, startTime: "10:00", endTime: "11:00" }
            : schedule,
        ),
      }).ok,
    ).toBe(true);
    expect(
      services.appointments.bookGuest({
        id: "apt-full-day",
        barberId: DEMO_IDS.barbers.arman,
        barberUserId: DEMO_IDS.users.barberArman,
        serviceId: DEMO_IDS.services.armanHair,
        guestName: "مهمان",
        guestPhone: null,
        date: "2026-11-30",
        time: "10:00",
      }).ok,
    ).toBe(true);
    expect(
      services.blockedTimes.create({
        barberId: DEMO_IDS.barbers.arman,
        blockedTime: {
          id: "block-full-day",
          barberId: DEMO_IDS.barbers.arman,
          date: "2026-11-30",
          startTime: "10:30",
          endTime: "11:00",
          reason: null,
        },
      }).ok,
    ).toBe(true);

    renderCalendar();

    expect(await screen.findByText("وقت آزادی وجود ندارد")).toBeInTheDocument();
    expect(
      screen.getByTestId("appointment-calendar-block"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("blocked-calendar-block")).toBeInTheDocument();
  });

  it("provides a horizontally scrollable weekly view", async () => {
    useClockStore.getState().setNow(tehranIso("2026-11-28", "08:00:00"));
    renderCalendar();
    fireEvent.click(await screen.findByRole("button", { name: "نمای هفتگی" }));

    const scroller = screen.getByTestId("weekly-calendar-scroll");
    expect(scroller).toHaveClass("overflow-x-auto");
    expect(scroller.querySelector(".min-w-\\[1050px\\]")).not.toBeNull();
  });
});
