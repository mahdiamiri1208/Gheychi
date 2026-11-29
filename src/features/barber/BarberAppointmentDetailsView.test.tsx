import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { tehranIso } from "@/test/time";
import { BarberAppointmentDetailsView } from "./BarberAppointmentDetailsView";
import { BarberWorkspaceProvider } from "./BarberWorkspaceProvider";

function renderDetails() {
  return render(
    <BarberWorkspaceProvider>
      <BarberAppointmentDetailsView
        appointmentId={DEMO_IDS.appointments.upcomingBooked}
      />
    </BarberWorkspaceProvider>,
  );
}

beforeEach(() => {
  window.localStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(tehranIso("2026-11-28", "08:00:00"));
  useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, "BARBER");
});

afterEach(cleanup);

describe("BarberAppointmentDetailsView", () => {
  it("confirms arrival and completion through valid lifecycle actions", async () => {
    renderDetails();
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.barber.details.markArrived,
      }),
    );
    let dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: messages.barber.details.markArrived,
      }),
    );

    await waitFor(() =>
      expect(
        screen.getAllByText(messages.statuses.appointment.ARRIVED).length,
      ).toBeGreaterThan(0),
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.barber.details.complete }),
    );
    dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: messages.barber.details.complete,
      }),
    );

    await waitFor(() =>
      expect(
        screen.getAllByText(messages.statuses.appointment.COMPLETED).length,
      ).toBeGreaterThan(0),
    );
    expect(
      screen.queryByRole("button", { name: messages.barber.details.complete }),
    ).toBeNull();
  });

  it("requires a barber cancellation reason and persists it", async () => {
    renderDetails();
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.barber.details.cancel,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: messages.barber.details.confirmCancellation,
      }),
    );

    expect(
      within(dialog).getByText(messages.errors.CANCELLATION_REASON_REQUIRED),
    ).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText(/دلیل لغو/), {
      target: { value: "تغییر برنامه آرایشگر" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: messages.barber.details.confirmCancellation,
      }),
    );

    expect(await screen.findByText("تغییر برنامه آرایشگر")).toBeInTheDocument();
    expect(
      screen.getAllByText(messages.statuses.appointment.CANCELLED).length,
    ).toBeGreaterThan(0);
  });
});
