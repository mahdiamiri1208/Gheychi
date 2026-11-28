import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOW, DEMO_TODAY } from "@/config/app";
import { routes } from "@/config/routes";
import { Role, type Appointment } from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { CustomerRescheduleView } from "./CustomerRescheduleView";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

function appointmentFixture(appointmentId: string): Appointment {
  const appointment = useDemoDatabaseStore
    .getState()
    .database.appointments.find((entry) => entry.id === appointmentId);
  if (!appointment) throw new Error("Missing appointment fixture");
  return appointment;
}

function timeRange(startTime: string, endTime: string) {
  return `${toPersianDigits(startTime)} ${messages.components.time.to} ${toPersianDigits(endTime)}`;
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  pushMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
  useSessionStore
    .getState()
    .signIn(DEMO_IDS.users.customer2, Role.CUSTOMER);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CustomerRescheduleView", () => {
  it("shows the cutoff error without invalid reschedule controls", async () => {
    useClockStore.getState().setNow("2026-11-28T10:31:00+03:30");

    render(
      <CustomerRescheduleView
        appointmentId={DEMO_IDS.appointments.normalReschedule}
      />,
    );

    expect(
      await screen.findByText(messages.errors.RESCHEDULE_CUTOFF_PASSED),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: new RegExp(messages.customer.reschedule.chooseDate),
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("group", {
        name: messages.customer.reschedule.chooseTime,
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", {
        name: messages.customer.reschedule.confirm,
      }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("confirms the old-versus-new time and preserves the appointment identity", async () => {
    const appointment = appointmentFixture(
      DEMO_IDS.appointments.normalReschedule,
    );
    const availability = services.availability.getDay({
      barberId: appointment.barberId,
      date: DEMO_TODAY,
      durationMinutes: appointment.durationMinutes,
      excludeAppointmentId: appointment.id,
    });
    if (!availability.ok) throw new Error("Missing availability fixture");
    const nextSlot = availability.value.slots.find(
      (slot) => slot.startTime > appointment.time,
    );
    if (!nextSlot) throw new Error("Missing later availability fixture");
    const rescheduleSpy = vi.spyOn(
      services.appointmentReschedule,
      "reschedule",
    );

    render(
      <CustomerRescheduleView
        appointmentId={DEMO_IDS.appointments.normalReschedule}
      />,
    );

    fireEvent.click(
      await screen.findByRole("button", {
        name: new RegExp(`^${messages.customer.reschedule.chooseDate}:`),
      }),
    );
    const dateDialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dateDialog).getByRole("button", { name: messages.common.today }),
    );

    const timeGroup = await screen.findByRole("group", {
      name: messages.customer.reschedule.chooseTime,
    });
    fireEvent.click(
      within(timeGroup).getByRole("button", {
        name: toPersianDigits(`${nextSlot.startTime}–${nextSlot.endTime}`),
      }),
    );

    expect(
      screen.getByText(messages.customer.reschedule.allowanceNote),
    ).toBeInTheDocument();
    const confirmButton = screen.getByRole("button", {
      name: messages.customer.reschedule.confirm,
    });
    expect(confirmButton).toBeEnabled();
    fireEvent.click(confirmButton);

    const confirmationDialog = await screen.findByRole("dialog");
    expect(
      within(confirmationDialog).getByRole("heading", {
        name: messages.customer.reschedule.confirmTitle,
      }),
    ).toBeInTheDocument();
    expect(
      within(confirmationDialog).getByText(
        messages.customer.reschedule.oldTime,
      ),
    ).toBeInTheDocument();
    expect(
      within(confirmationDialog).getByText(
        messages.customer.reschedule.newTime,
      ),
    ).toBeInTheDocument();
    expect(
      within(confirmationDialog).getByText(
        timeRange(appointment.time, appointment.endTime),
      ),
    ).toBeInTheDocument();
    expect(
      within(confirmationDialog).getByText(
        timeRange(nextSlot.startTime, nextSlot.endTime),
      ),
    ).toBeInTheDocument();
    expect(
      within(confirmationDialog).getAllByText(formatJalaliDate(DEMO_TODAY)),
    ).toHaveLength(2);

    fireEvent.click(
      within(confirmationDialog).getByRole("button", {
        name: messages.customer.reschedule.confirm,
      }),
    );

    await waitFor(() => {
      expect(rescheduleSpy).toHaveBeenCalledWith({
        appointmentId: appointment.id,
        customerId: appointment.customerId,
        date: DEMO_TODAY,
        time: nextSlot.startTime,
      });
      expect(pushMock).toHaveBeenCalledWith(
        routes.customer.appointment(appointment.id),
      );
    });

    const updated = useDemoDatabaseStore
      .getState()
      .database.appointments.find((entry) => entry.id === appointment.id);
    expect(updated).toMatchObject({
      id: appointment.id,
      barberId: appointment.barberId,
      serviceId: appointment.serviceId,
      customerId: appointment.customerId,
      date: DEMO_TODAY,
      time: nextSlot.startTime,
      endTime: nextSlot.endTime,
    });
  });

  it("shows the delay-remedy note when the ordinary cutoff has passed", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);

    render(
      <CustomerRescheduleView
        appointmentId={DEMO_IDS.appointments.bookedDelayRemedy}
      />,
    );

    expect(
      await screen.findByText(messages.customer.reschedule.remedyNote),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(messages.customer.reschedule.allowanceNote),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: messages.customer.reschedule.confirm,
      }),
    ).toBeDisabled();
  });
});
