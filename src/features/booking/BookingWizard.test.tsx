import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "@/config/routes";
import { DEMO_NOW, DEMO_TODAY } from "@/config/app";
import { Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import {
  LAST_BOOKING_STORAGE_KEY,
  saveBookingIntent,
} from "@/utils/auth-intent";
import { formatJalaliDate } from "@/utils/jalali";
import { BookingWizard } from "./BookingWizard";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function renderWizard() {
  return render(<BookingWizard barberId={DEMO_IDS.barbers.arman} />);
}

async function continueFromService() {
  const serviceResult = services.services.getById(DEMO_IDS.services.armanHair);
  if (!serviceResult.ok || !serviceResult.value) {
    throw new Error("Seed service unavailable");
  }
  fireEvent.click(
    screen.getByRole("button", {
      name: `${messages.components.actions.select} ${serviceResult.value.name}`,
    }),
  );
  fireEvent.click(screen.getByRole("button", { name: messages.common.next }));
  await screen.findByRole("heading", {
    name: messages.customer.booking.stepDate,
  });
}

describe("BookingWizard", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    pushMock.mockClear();
    useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
    useClockStore.getState().setNow(DEMO_NOW);
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("books one service and persists the success reference", async () => {
    const before = useDemoDatabaseStore.getState().database.appointments.length;
    renderWizard();

    await screen.findByRole("heading", {
      name: messages.customer.booking.stepBarber,
    });
    fireEvent.click(screen.getByRole("button", { name: messages.common.next }));
    await screen.findByRole("heading", {
      name: messages.customer.booking.stepService,
    });
    await continueFromService();

    const dateGroup = screen.getByRole("group", {
      name: messages.public.selectDate,
    });
    fireEvent.click(
      within(dateGroup).getByRole("button", {
        name: new RegExp(formatJalaliDate(DEMO_TODAY)),
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: messages.common.next }));

    const timeGroup = await screen.findByRole("group", {
      name: messages.components.time.chooseSlot,
    });
    fireEvent.click(within(timeGroup).getAllByRole("button")[0]);
    fireEvent.click(screen.getByRole("button", { name: messages.common.next }));

    await screen.findByRole("heading", {
      name: messages.customer.booking.reviewTitle,
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: messages.customer.booking.confirmBooking,
      }),
    );

    await screen.findByRole("heading", {
      name: messages.customer.booking.successTitle,
    });
    const appointmentId = window.sessionStorage.getItem(
      LAST_BOOKING_STORAGE_KEY,
    );
    expect(appointmentId).toMatch(/^apt-/);
    await waitFor(() => {
      expect(
        useDemoDatabaseStore.getState().database.appointments,
      ).toHaveLength(before + 1);
    });
    expect(
      useDemoDatabaseStore
        .getState()
        .database.appointments.find(
          (appointment) => appointment.id === appointmentId,
        ),
    ).toMatchObject({
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      customerId: DEMO_IDS.customers.customer1,
      date: DEMO_TODAY,
      status: "BOOKED",
      bookingSource: "CUSTOMER",
      confirmationStatus: "NOT_REQUIRED",
      customerAccepted: true,
    });
  }, 15_000);

  it("resumes a valid service, date, and time directly at review", async () => {
    saveBookingIntent({
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: DEMO_TODAY,
      time: "11:00",
    });
    renderWizard();

    await screen.findByRole("heading", {
      name: messages.customer.booking.reviewTitle,
    });
    expect(screen.getByText(messages.customer.booking.resumed)).toBeTruthy();
    expect(
      services.availability.getDay({
        barberId: DEMO_IDS.barbers.arman,
        date: DEMO_TODAY,
        durationMinutes: 30,
      }).ok,
    ).toBe(true);
  });

  it("clears a stale resumed time and returns to the barber step", async () => {
    saveBookingIntent({
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: DEMO_TODAY,
      time: "09:00",
    });
    renderWizard();

    expect(
      await screen.findByText(messages.customer.booking.bookingRace),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: messages.customer.booking.stepBarber,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        name: messages.customer.booking.reviewTitle,
      }),
    ).toBeNull();
  });

  it("wraps long barber names in the header and selected-barber summary", async () => {
    const database = structuredClone(useDemoDatabaseStore.getState().database);
    const barber = database.barbers.find(
      (candidate) => candidate.id === DEMO_IDS.barbers.arman,
    );
    if (!barber) throw new Error("Missing seed barber");
    const longName = "آ".repeat(160);
    barber.name = longName;
    useDemoDatabaseStore.getState().replaceDatabase(database);
    renderWizard();

    await screen.findByRole("heading", { name: longName });
    for (const element of screen.getAllByText(longName)) {
      expect(element).toHaveClass("break-words");
    }
  });

  it("recomputes availability and asks for a new time after a booking race", async () => {
    const bookSpy = vi
      .spyOn(services.appointments, "bookCustomer")
      .mockReturnValue({ ok: false, error: "SLOT_UNAVAILABLE" });
    saveBookingIntent({
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: DEMO_TODAY,
      time: "11:00",
    });
    renderWizard();
    await screen.findByRole("heading", {
      name: messages.customer.booking.reviewTitle,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: messages.customer.booking.confirmBooking,
      }),
    );

    await screen.findByRole("heading", {
      name: messages.customer.booking.stepTime,
    });
    expect(bookSpy).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(messages.customer.booking.bookingRace),
    ).toBeTruthy();
    expect(window.sessionStorage.getItem(LAST_BOOKING_STORAGE_KEY)).toBeNull();
  });

  it("cancels without creating an appointment and returns to the barber profile", async () => {
    const before = useDemoDatabaseStore.getState().database.appointments.length;
    renderWizard();
    await screen.findByRole("heading", {
      name: messages.customer.booking.stepBarber,
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: messages.customer.booking.cancelFlow,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: messages.common.cancel }),
    );

    expect(pushMock).toHaveBeenCalledWith(
      routes.barberProfile(DEMO_IDS.barbers.arman),
    );
    expect(useDemoDatabaseStore.getState().database.appointments).toHaveLength(
      before,
    );
  });
});
