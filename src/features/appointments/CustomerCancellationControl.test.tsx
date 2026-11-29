import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/app";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { tehranIso } from "@/test/time";
import { CustomerCancellationControl } from "./CustomerCancellationControl";

function appointmentFixture() {
  const database = useDemoDatabaseStore.getState().database;
  const appointment = database.appointments.find(
    (entry) => entry.id === DEMO_IDS.appointments.upcomingBooked,
  );
  const internalState = database.appointmentInternalStates.find(
    (entry) => entry.appointmentId === DEMO_IDS.appointments.upcomingBooked,
  );
  if (!appointment || !internalState)
    throw new Error("Missing booking fixture");
  return { appointment, internalState };
}

beforeEach(() => {
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
});

afterEach(cleanup);

describe("CustomerCancellationControl", () => {
  it("previews early versus late classification from the simulated clock", async () => {
    const { appointment, internalState } = appointmentFixture();
    render(
      <CustomerCancellationControl
        appointment={appointment}
        internalState={internalState}
        customerId={DEMO_IDS.customers.customer1}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "لغو نوبت" }));
    let dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("لغو به‌موقع مشتری")).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "نگه داشتن نوبت" }),
    );

    useClockStore.getState().setNow(tehranIso("2026-11-29", "10:30:00"));
    fireEvent.click(screen.getByRole("button", { name: "لغو نوبت" }));
    dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("لغو دیرهنگام مشتری")).toBeInTheDocument();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "تأیید لغو نوبت" }),
    );
    await waitFor(() => {
      const updated = useDemoDatabaseStore
        .getState()
        .database.appointments.find(
          (entry) => entry.id === DEMO_IDS.appointments.upcomingBooked,
        );
      expect(updated).toMatchObject({
        status: "CANCELLED",
        cancellationReason: "CUSTOMER_LATE",
      });
    });
  });
});
