import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { CustomerAppointmentDetailsView } from "@/features/appointments/CustomerAppointmentDetailsView";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { tehranIso } from "@/test/time";
import { BarberAppointmentsView } from "./BarberAppointmentsView";
import { BarberCalendarView } from "./BarberCalendarView";
import { BarberDashboardView } from "./BarberDashboardView";
import { BarberWorkspaceProvider } from "./BarberWorkspaceProvider";

beforeEach(() => {
  window.localStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(tehranIso("2026-11-30", "08:00:00"));
  useSessionStore.getState().signIn(DEMO_IDS.users.customer1, "CUSTOMER");
});

afterEach(cleanup);

describe("customer-to-barber workspace integration", () => {
  it("shows a Phase 2 customer booking on calendar, list and dashboard with CUSTOMER badges", async () => {
    const booking = services.appointments.bookCustomer({
      id: "apt-customer-to-barber",
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanStyle,
      customerId: DEMO_IDS.customers.customer1,
      date: "2026-11-30",
      time: "10:00",
    });
    expect(booking.ok).toBe(true);

    useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, "BARBER");
    render(
      <BarberWorkspaceProvider>
        <BarberDashboardView />
        <BarberAppointmentsView />
        <BarberCalendarView />
      </BarberWorkspaceProvider>,
    );

    const badges = await screen.findAllByText("رزرو مشتری");
    expect(badges.length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("نگار احمدی").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByTestId("appointment-calendar-block")).toHaveTextContent(
      "۱۰:۰۰",
    );
  });

  it("shows the barber cancellation reason in customer appointment details", async () => {
    const cancelled = services.appointmentCancellation.cancel({
      appointmentId: DEMO_IDS.appointments.upcomingBooked,
      actor: "BARBER",
      barberId: DEMO_IDS.barbers.arman,
      reason: "تعطیلی نوسازی سالن",
    });
    expect(cancelled.ok).toBe(true);

    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, "CUSTOMER");
    render(
      <CustomerAppointmentDetailsView
        appointmentId={DEMO_IDS.appointments.upcomingBooked}
      />,
    );

    expect(await screen.findByText("تعطیلی نوسازی سالن")).toBeInTheDocument();
  });
});
