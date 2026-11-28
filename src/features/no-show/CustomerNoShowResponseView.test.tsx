import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { notify } from "@/components/ui";
import { DEMO_NOW } from "@/config/app";
import * as appointmentHooks from "@/features/appointments/useCustomerAppointment";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { isoInTehran } from "@/utils/time";
import { CustomerNoShowResponseView } from "./CustomerNoShowResponseView";

vi.mock("@/components/ui", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/ui")>();
  return { ...actual, notify: vi.fn() };
});

function renderResponse(
  appointmentId: string = DEMO_IDS.appointments.noShowPending,
) {
  return render(<CustomerNoShowResponseView appointmentId={appointmentId} />);
}

function detailValue(label: string) {
  return screen.getByText(label).parentElement?.querySelector("dd");
}

beforeEach(() => {
  window.localStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
  useSessionStore.getState().signIn(DEMO_IDS.users.customer2, "CUSTOMER");
});

afterEach(cleanup);

describe("CustomerNoShowResponseView", () => {
  it("shows pending report facts and only the eligible response actions", async () => {
    const database = createSeedDatabase();
    const appointment = database.appointments.find(
      (item) => item.id === DEMO_IDS.appointments.noShowPending,
    )!;
    const report = database.noShowReports.find(
      (item) => item.appointmentId === appointment.id,
    )!;
    appointment.delayMinutes = 30;
    appointment.expectedArrivalTime = "09:30";
    useDemoDatabaseStore.getState().replaceDatabase(database);
    const canRespond = vi.spyOn(services.noShowReviews, "canRespond");

    renderResponse();

    expect(
      await screen.findByRole("button", {
        name: messages.noShowResponse.confirm,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: messages.noShowResponse.dispute }),
    ).toBeInTheDocument();
    expect(canRespond).toHaveBeenCalledWith({
      reportId: report.id,
      customerUserId: DEMO_IDS.users.customer2,
    });
    expect(
      screen.getByText(messages.noShowResponse.pendingWarning),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.statuses.noShow.PENDING_CUSTOMER),
    ).toBeInTheDocument();
    expect(detailValue(messages.customer.barber)).toHaveTextContent(
      appointment.barberName,
    );
    expect(
      detailValue(messages.components.appointment.dateAndTime),
    ).toHaveTextContent(formatJalaliDate(appointment.date));
    expect(
      detailValue(messages.noShowResponse.scheduledTime),
    ).toHaveTextContent(
      `${toPersianDigits(appointment.time)} ${messages.components.time.to} ${toPersianDigits(appointment.endTime)}`,
    );
    expect(
      detailValue(messages.noShowResponse.expectedArrival),
    ).toHaveTextContent(toPersianDigits(appointment.expectedArrivalTime));

    const reportedAt = isoInTehran(new Date(report.reportedAt));
    expect(detailValue(messages.noShowResponse.reportedAt)).toHaveTextContent(
      `${formatJalaliDate(reportedAt.slice(0, 10))} · ${toPersianDigits(
        reportedAt.slice(11, 16),
      )}`,
    );
  });

  it("submits a dispute, removes actions, and does not apply a penalty", async () => {
    const respond = vi.spyOn(services.noShowReviews, "respond");
    renderResponse();

    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.noShowResponse.dispute,
      }),
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog).getByRole("heading", {
        name: messages.noShowResponse.disputeTitle,
      }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getAllByText(messages.noShowResponse.disputeDescription)
        .length,
    ).toBeGreaterThan(0);
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: messages.noShowResponse.dispute,
      }),
    );

    await waitFor(() => {
      expect(
        screen.queryByRole("button", {
          name: messages.noShowResponse.confirm,
        }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("button", {
          name: messages.noShowResponse.dispute,
        }),
      ).not.toBeInTheDocument();
    });
    expect(respond).toHaveBeenCalledWith({
      reportId: DEMO_IDS.noShowReports.pending,
      customerUserId: DEMO_IDS.users.customer2,
      response: "DISPUTE",
    });
    expect(notify).toHaveBeenCalledWith({
      title: messages.noShowResponse.disputeSuccess,
    });
    expect(
      screen.getByText(messages.statuses.noShow.DISPUTED),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.errors.NO_SHOW_RESPONSE_ALREADY_SUBMITTED),
    ).toBeInTheDocument();

    const database = useDemoDatabaseStore.getState().database;
    expect(
      database.noShowReports.find(
        (report) => report.id === DEMO_IDS.noShowReports.pending,
      ),
    ).toMatchObject({ status: "DISPUTED", respondedAt: expect.any(String) });
    expect(
      database.appointmentInternalStates.find(
        (state) => state.appointmentId === DEMO_IDS.appointments.noShowPending,
      )?.noShowPenaltyApplied,
    ).toBe(false);
  });

  it("shows the already-submitted message instead of a second response", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer4, "CUSTOMER");
    const respond = vi.spyOn(services.noShowReviews, "respond");

    renderResponse(DEMO_IDS.appointments.noShowDisputed);

    expect(
      await screen.findByText(
        messages.errors.NO_SHOW_RESPONSE_ALREADY_SUBMITTED,
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.noShowResponse.confirm }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.noShowResponse.dispute }),
    ).not.toBeInTheDocument();
    expect(respond).not.toHaveBeenCalled();
  });

  it("shows the not-applicable message for a guest report", async () => {
    const database = createSeedDatabase();
    const appointment = database.appointments.find(
      (item) => item.id === DEMO_IDS.appointments.noShowNotApplicable,
    )!;
    const internalState = database.appointmentInternalStates.find(
      (state) => state.appointmentId === appointment.id,
    )!;
    const noShowReport = database.noShowReports.find(
      (report) => report.appointmentId === appointment.id,
    )!;
    vi.spyOn(appointmentHooks, "useCustomerAppointment").mockReturnValue({
      status: "ready",
      data: {
        record: { appointment, internalState },
        noShowReport,
        customerId: DEMO_IDS.customers.customer2,
      },
    });

    renderResponse(appointment.id);

    expect(
      await screen.findByText(messages.noShowResponse.notApplicable),
    ).toBeInTheDocument();
    expect(
      screen.getByText(messages.statuses.noShow.NOT_APPLICABLE),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.noShowResponse.confirm }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: messages.noShowResponse.dispute }),
    ).not.toBeInTheDocument();
  });
});
