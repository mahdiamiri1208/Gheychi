import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOW } from "@/config/app";
import {
  AppointmentStatus,
  BookingSource,
  ClaimStatus,
  Role,
} from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { CustomerClaimsView } from "./CustomerClaimsView";

const { notifyMock } = vi.hoisted(() => ({ notifyMock: vi.fn() }));

vi.mock("@/hooks/useHydrated", () => ({ useHydrated: () => true }));
vi.mock("@/components/ui/Toast", () => ({ notify: notifyMock }));

function claimableAppointment() {
  const appointment = useDemoDatabaseStore
    .getState()
    .database.appointments.find(
      (entry) => entry.id === DEMO_IDS.appointments.unclaimedGuest,
    );
  if (!appointment) throw new Error("Missing claimable appointment fixture");
  return appointment;
}

beforeEach(() => {
  window.localStorage.clear();
  notifyMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
  useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CustomerClaimsView", () => {
  it("confirms a guest appointment into history without changing its source or acceptance", async () => {
    const appointment = claimableAppointment();
    const decideSpy = vi.spyOn(services.claims, "decide");
    const { container } = render(<CustomerClaimsView />);

    expect(container.firstElementChild).toHaveAttribute("dir", "rtl");
    expect(
      await screen.findByRole("button", { name: messages.claims.confirm }),
    ).toBeInTheDocument();
    expect(screen.getByText(appointment.barberName)).toBeInTheDocument();
    expect(screen.getByText(appointment.serviceName)).toBeInTheDocument();
    expect(
      screen.getByText(formatJalaliDate(appointment.date)),
    ).toBeInTheDocument();
    expect(
      screen.getByText(toPersianDigits(appointment.time)),
    ).toBeInTheDocument();
    expect(screen.getByText(appointment.guestName ?? "")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: messages.claims.confirm }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(messages.claims.confirmTitle);
    expect(dialog).toHaveTextContent(messages.claims.confirmDescription);
    fireEvent.click(
      within(dialog).getByRole("button", { name: messages.claims.confirm }),
    );

    await waitFor(() => {
      expect(notifyMock).toHaveBeenCalledWith({
        title: messages.claims.confirmSuccess,
        tone: "success",
      });
    });
    expect(decideSpy).toHaveBeenCalledWith({
      appointmentId: appointment.id,
      userId: DEMO_IDS.users.customer1,
      session: {
        userId: DEMO_IDS.users.customer1,
        activeSessionRoles: [Role.CUSTOMER],
        authenticated: true,
      },
      decision: "CONFIRM",
    });

    expect(
      await screen.findByRole("heading", { name: messages.empty.noClaims }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.claims.confirm }),
    ).not.toBeInTheDocument();

    const history = services.appointments.listByCustomerId(
      DEMO_IDS.customers.customer1,
    );
    expect(history.ok).toBe(true);
    if (!history.ok) throw new Error("Could not load customer history");
    expect(
      history.value.find((entry) => entry.id === appointment.id),
    ).toMatchObject({
      customerId: DEMO_IDS.customers.customer1,
      status: AppointmentStatus.BOOKED,
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    });

    const database = useDemoDatabaseStore.getState().database;
    expect(
      database.claims.find((claim) => claim.appointmentId === appointment.id),
    ).toMatchObject({
      userId: DEMO_IDS.users.customer1,
      status: ClaimStatus.CONFIRMED,
    });
    expect(
      database.appointmentInternalStates.find(
        (entry) => entry.appointmentId === appointment.id,
      ),
    ).toMatchObject({ claimedGuest: true });
  });

  it("rejects a claim from the inbox while leaving the appointment booked and unowned", async () => {
    const appointment = claimableAppointment();
    render(<CustomerClaimsView />);

    fireEvent.click(
      await screen.findByRole("button", { name: messages.claims.reject }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(messages.claims.rejectTitle);
    expect(dialog).toHaveTextContent(messages.claims.rejectDescription);
    fireEvent.click(
      within(dialog).getByRole("button", { name: messages.claims.reject }),
    );

    expect(
      await screen.findByRole("heading", { name: messages.empty.noClaims }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.claims.reject }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.claims.confirm }),
    ).not.toBeInTheDocument();
    expect(notifyMock).toHaveBeenCalledWith({
      title: messages.claims.rejectSuccess,
      tone: "success",
    });

    const database = useDemoDatabaseStore.getState().database;
    expect(
      database.appointments.find((entry) => entry.id === appointment.id),
    ).toMatchObject({
      customerId: null,
      status: AppointmentStatus.BOOKED,
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    });
    expect(
      database.claims.find((claim) => claim.appointmentId === appointment.id),
    ).toMatchObject({
      userId: DEMO_IDS.users.customer1,
      status: ClaimStatus.REJECTED,
    });
  });

  it("shows the empty state when the verified phone has no matching guest appointment", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer4, Role.CUSTOMER);
    render(<CustomerClaimsView />);

    expect(
      await screen.findByRole("heading", { name: messages.empty.noClaims }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.claims.emptyDescription),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.claims.confirm }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.claims.reject }),
    ).not.toBeInTheDocument();
  });
});
