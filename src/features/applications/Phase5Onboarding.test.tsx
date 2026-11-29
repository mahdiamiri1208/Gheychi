import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "@/config/routes";
import { ApplicationStatus, Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { AdminApplicationDetailView } from "@/features/admin/AdminApplicationDetailView";
import { BecomeABarberView } from "./BecomeABarberView";
import { CustomerApplicationsView } from "./CustomerApplicationsView";

const { pushMock, replaceMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: replaceMock }),
}));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  pushMock.mockClear();
  replaceMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signOut();
});

afterEach(cleanup);

function signIn(userId: string, role: Role) {
  useSessionStore.getState().signIn(userId, role);
}

describe("customer barber onboarding", () => {
  it("validates aligned hours and submits a pending application", async () => {
    const user = userEvent.setup();
    signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    render(<BecomeABarberView />);

    const name = await screen.findByLabelText(/نام عمومی آرایشگر/);
    await user.type(name, "سالن مشترک");
    const start = screen.getByLabelText(/ساعت شروع/);
    await user.clear(start);
    await user.type(start, "09:15");
    await user.click(
      screen.getByRole("button", { name: messages.applications.submit }),
    );
    expect(
      await screen.findByText(messages.validation.alignedTime),
    ).toBeInTheDocument();

    await user.clear(start);
    await user.type(start, "09:00");
    await user.click(
      screen.getByRole("button", { name: messages.applications.submit }),
    );
    expect(
      await screen.findByText(messages.applications.pendingTitle),
    ).toBeInTheDocument();
    const applications = useDemoDatabaseStore
      .getState()
      .database.applications.filter(
        (application) => application.userId === DEMO_IDS.users.customer1,
      );
    expect(applications).toHaveLength(1);
    expect(applications[0]).toMatchObject({
      name: "سالن مشترک",
      status: ApplicationStatus.PENDING,
    });
  });

  it("blocks duplicate pending applications and existing barbers", async () => {
    signIn(DEMO_IDS.users.customer4, Role.CUSTOMER);
    const pending = render(<BecomeABarberView />);
    expect(
      await screen.findByText(messages.applications.pendingTitle),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText(messages.applications.publicName),
    ).not.toBeInTheDocument();
    pending.unmount();

    signIn(DEMO_IDS.users.dualBarber, Role.CUSTOMER);
    render(<BecomeABarberView />);
    expect(
      await screen.findByText(messages.applications.alreadyBarberTitle),
    ).toBeInTheDocument();
  });

  it("shows rejection notes and starts OTP reauthentication for approved applications", async () => {
    const user = userEvent.setup();
    signIn(DEMO_IDS.users.dualBarber, Role.CUSTOMER);
    const approved = render(<CustomerApplicationsView />);
    const reauthenticate = await screen.findByRole("button", {
      name: messages.auth.reauthenticate,
    });
    await user.click(reauthenticate);
    await waitFor(() =>
      expect(pushMock).toHaveBeenCalledWith(`${routes.verify}?reauth=1`),
    );
    expect(window.sessionStorage.getItem("gheychi-auth-return")).toBe(
      routes.customer.applications,
    );
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);
    approved.unmount();

    signIn(DEMO_IDS.users.customer5, Role.CUSTOMER);
    render(<CustomerApplicationsView />);
    expect(
      await screen.findByText(
        "بازه ساعت کاری پیشنهادی برای این نسخه قابل تأیید نبود.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: messages.applications.reapply })[0],
    ).toHaveAttribute("href", routes.customer.becomeABarber);
  });
});

describe("admin application review", () => {
  it("approves with confirmation and creates the barber without changing the applicant session", async () => {
    const user = userEvent.setup();
    signIn(DEMO_IDS.users.customer4, Role.CUSTOMER);
    const applicantSession = structuredClone(
      useSessionStore.getState().session,
    );
    signIn(DEMO_IDS.users.admin, Role.ADMIN);
    render(
      <AdminApplicationDetailView
        applicationId={DEMO_IDS.applications.pending}
      />,
    );

    await user.click(
      await screen.findByRole("button", { name: messages.admin.approve }),
    );
    expect(
      screen.getByRole("dialog", { name: messages.admin.approveTitle }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: messages.admin.approveConfirm }),
    );

    await waitFor(() => {
      const application = useDemoDatabaseStore
        .getState()
        .database.applications.find(
          (candidate) => candidate.id === DEMO_IDS.applications.pending,
        );
      expect(application?.status).toBe(ApplicationStatus.APPROVED);
    });
    const database = useDemoDatabaseStore.getState().database;
    expect(
      database.barbers.some(
        (barber) => barber.userId === DEMO_IDS.users.customer4,
      ),
    ).toBe(true);
    expect(applicantSession?.activeSessionRoles).toEqual([Role.CUSTOMER]);
    signIn(DEMO_IDS.users.customer4, Role.CUSTOMER);
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);
  });

  it("requires a rejection note and makes the reviewed application read-only", async () => {
    const user = userEvent.setup();
    signIn(DEMO_IDS.users.admin, Role.ADMIN);
    render(
      <AdminApplicationDetailView
        applicationId={DEMO_IDS.applications.pending}
      />,
    );

    await user.click(
      await screen.findByRole("button", { name: messages.admin.reject }),
    );
    await user.click(
      screen.getByRole("button", { name: messages.admin.rejectConfirm }),
    );
    expect(
      await screen.findByText(messages.admin.noteRequired),
    ).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/دلیل رد/),
      "ساعت‌های پیشنهادی نیاز به اصلاح دارد.",
    );
    await user.click(
      screen.getByRole("button", { name: messages.admin.rejectConfirm }),
    );

    expect(
      await screen.findByText(messages.admin.reviewedReadOnly),
    ).toBeInTheDocument();
    const application = services.applications.getForAdmin(
      DEMO_IDS.applications.pending,
      {
        userId: DEMO_IDS.users.admin,
        activeSessionRoles: [Role.ADMIN],
        authenticated: true,
      },
    );
    expect(application.ok && application.value?.reviewNote).toBe(
      "ساعت‌های پیشنهادی نیاز به اصلاح دارد.",
    );
    expect(
      screen.queryByRole("button", { name: messages.admin.approve }),
    ).not.toBeInTheDocument();
  });
});
