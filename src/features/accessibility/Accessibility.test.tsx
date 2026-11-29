import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, it, vi } from "vitest";
import { ConfirmationDialog } from "@/components/shared/dialogs/ConfirmationDialog";
import { CalendarGrid } from "@/components/ui/calendar/CalendarGrid";
import { DEMO_NOW, DEMO_TODAY } from "@/config/app";
import { Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { expectAccessible } from "@/test/accessibility";
import { toJalali } from "@/utils/jalali";
import { saveAuthPhone } from "@/features/auth/auth-flow";
import { VerifyForm } from "@/features/auth/VerifyForm";
import { LoginForm } from "@/features/auth/LoginForm";
import { BecomeABarberView } from "@/features/applications/BecomeABarberView";
import { BookingWizard } from "@/features/booking/BookingWizard";
import { BarberCalendarView } from "@/features/barber/BarberCalendarView";
import { BarberWorkspaceProvider } from "@/features/barber/BarberWorkspaceProvider";
import { AdminApplicationDetailView } from "@/features/admin/AdminApplicationDetailView";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(DEMO_NOW);
  useSessionStore.getState().signOut();
});

afterEach(cleanup);

describe("accessibility audits", () => {
  it("audits phone login", async () => {
    const { container } = render(<LoginForm />);
    await screen.findByRole("heading", { name: messages.auth.loginTitle });
    await expectAccessible(container);
  });

  it("audits OTP verification", async () => {
    services.auth.requestOtp("09121000001");
    saveAuthPhone("09121000001");
    const { container } = render(<VerifyForm />);
    await screen.findByRole("heading", { name: messages.auth.verifyTitle });
    await expectAccessible(container);
  });

  it("audits the booking service step", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    const { container } = render(
      <BookingWizard barberId={DEMO_IDS.barbers.arman} />,
    );
    fireEvent.click(
      await screen.findByRole("button", { name: messages.common.next }),
    );
    await screen.findByRole("heading", {
      name: messages.customer.booking.stepService,
    });
    await expectAccessible(container);
  });

  it("audits the Jalali calendar grid", async () => {
    const { jy, jm } = toJalali(DEMO_TODAY);
    const { container } = render(
      <CalendarGrid
        year={jy}
        month={jm}
        todayDate={DEMO_TODAY}
        minDate={DEMO_TODAY}
        onSelect={vi.fn()}
        onMonthChange={vi.fn()}
      />,
    );
    await expectAccessible(container);
  });

  it("audits the barber operational calendar", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, Role.BARBER);
    const { container } = render(
      <BarberWorkspaceProvider>
        <BarberCalendarView />
      </BarberWorkspaceProvider>,
    );
    await screen.findByRole("heading", {
      name: messages.barber.calendar.title,
    });
    await expectAccessible(container);
  });

  it("audits the confirmation dialog", async () => {
    const { container } = render(
      <ConfirmationDialog
        open
        onOpenChange={vi.fn()}
        title={messages.components.dialogs.confirmationTitle}
        description={messages.components.dialogs.confirmationDescription}
        confirmLabel={messages.common.confirm}
        onConfirm={vi.fn()}
      />,
    );
    await screen.findByRole("dialog");
    await expectAccessible(container);
  });

  it("audits customer application and admin review pages", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    const customer = render(<BecomeABarberView />);
    await screen.findByLabelText(/نام عمومی آرایشگر/);
    await expectAccessible(customer.container);
    customer.unmount();

    useSessionStore.getState().signIn(DEMO_IDS.users.admin, Role.ADMIN);
    const admin = render(
      <AdminApplicationDetailView
        applicationId={DEMO_IDS.applications.pending}
      />,
    );
    await screen.findByRole("heading", {
      name: messages.admin.detailsTitle,
    });
    await expectAccessible(admin.container);
  });
});
