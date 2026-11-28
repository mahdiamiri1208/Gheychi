import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Appointment } from "@/domain/types";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "@/utils/persian";
import { RatingDialog } from "./RatingDialog";

const mocks = vi.hoisted(() => ({
  submit: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@/services/client", () => ({
  services: { ratings: { submit: mocks.submit } },
}));

vi.mock("@/components/ui/Toast", () => ({ notify: mocks.notify }));

const appointment: Appointment = {
  id: "appointment-1",
  barberId: "barber-1",
  barberName: "آرایشگر قیچی",
  serviceId: "service-1",
  serviceName: "اصلاح مو",
  durationMinutes: 30,
  date: "2026-11-27",
  time: "10:00",
  endTime: "10:30",
  customerId: "customer-1",
  customerName: "مشتری قیچی",
  customerPhone: "09120000000",
  guestName: null,
  guestPhone: null,
  status: "COMPLETED",
  cancellationReason: null,
  cancellationNote: null,
  confirmationStatus: "NOT_REQUIRED",
  delayMinutes: 0,
  expectedArrivalTime: null,
  bookingSource: "CUSTOMER",
  customerAccepted: true,
};

function starButton(rating: number) {
  return screen.getByRole("button", {
    name: `${toPersianDigits(rating)} ${messages.components.rating.star}`,
  });
}

beforeEach(() => {
  mocks.submit.mockReset();
  mocks.notify.mockReset();
});

afterEach(cleanup);

describe("RatingDialog", () => {
  it("submits the selected rating and reports customer success", () => {
    const onOpenChange = vi.fn();
    const onSuccess = vi.fn();
    mocks.submit.mockReturnValue({ ok: true, value: {} });

    render(
      <RatingDialog
        appointment={appointment}
        raterType="CUSTOMER"
        raterId="customer-user-1"
        open
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(messages.ratings.customerTitle),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(appointment.barberName),
    ).toBeInTheDocument();

    const submitButton = within(dialog).getByRole("button", {
      name: messages.ratings.submit,
    });
    expect(submitButton).toBeDisabled();

    fireEvent.click(starButton(5));
    expect(submitButton).toBeEnabled();
    fireEvent.click(submitButton);

    expect(mocks.submit).toHaveBeenCalledWith({
      appointmentId: appointment.id,
      raterId: "customer-user-1",
      raterType: "CUSTOMER",
      rating: 5,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(mocks.notify).toHaveBeenCalledWith({
      title: messages.ratings.customerSuccess,
      tone: "success",
    });
  });

  it("shows the duplicate service error without closing or reporting success", () => {
    const onOpenChange = vi.fn();
    const onSuccess = vi.fn();
    mocks.submit.mockReturnValue({ ok: false, error: "DUPLICATE_RATING" });

    render(
      <RatingDialog
        appointment={appointment}
        raterType="BARBER"
        raterId="barber-user-1"
        open
        onOpenChange={onOpenChange}
        onSuccess={onSuccess}
      />,
    );

    const dialog = screen.getByRole("dialog");
    expect(
      within(dialog).getByText(messages.ratings.barberTitle),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(appointment.customerName ?? ""),
    ).toBeInTheDocument();

    fireEvent.click(starButton(4));
    fireEvent.click(
      within(dialog).getByRole("button", { name: messages.ratings.submit }),
    );

    expect(mocks.submit).toHaveBeenCalledWith({
      appointmentId: appointment.id,
      raterId: "barber-user-1",
      raterType: "BARBER",
      rating: 4,
    });
    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      messages.errors.DUPLICATE_RATING,
    );
    expect(mocks.notify).toHaveBeenCalledWith({
      title: messages.errors.DUPLICATE_RATING,
      tone: "error",
    });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
