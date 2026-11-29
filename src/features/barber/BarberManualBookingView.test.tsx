import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { tehranIso } from "@/test/time";
import { BarberManualBookingView } from "./BarberManualBookingView";
import { BarberWorkspaceProvider } from "./BarberWorkspaceProvider";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

beforeEach(() => {
  window.localStorage.clear();
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  pushMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(tehranIso("2026-11-28", "10:00:00"));
  useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, "BARBER");
});

afterEach(cleanup);

describe("BarberManualBookingView", () => {
  it("preserves a valid calendar prefill when the service is selected", async () => {
    render(
      <BarberWorkspaceProvider>
        <BarberManualBookingView initialDate="2026-11-28" initialTime="14:00" />
      </BarberWorkspaceProvider>,
    );

    const service = await screen.findByRole("combobox", { name: /خدمت/ });
    fireEvent.keyDown(service, { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /^اصلاح مو ·/ }));

    expect(screen.getByRole("button", { name: "۱۴:۰۰" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("۱۴:۰۰ تا ۱۴:۳۰")).toBeInTheDocument();
  });

  it("shows a Persian invalid-phone error before creating a guest booking", async () => {
    render(
      <BarberWorkspaceProvider>
        <BarberManualBookingView initialDate="2026-11-28" initialTime="14:00" />
      </BarberWorkspaceProvider>,
    );

    fireEvent.change(
      await screen.findByRole("textbox", { name: /نام مهمان/ }),
      {
        target: { value: "مهمان آزمایشی" },
      },
    );
    const service = screen.getByRole("combobox", { name: /خدمت/ });
    fireEvent.keyDown(service, { key: "ArrowDown" });
    fireEvent.click(await screen.findByRole("option", { name: /^اصلاح مو ·/ }));
    fireEvent.change(
      screen.getByRole("textbox", { name: /شماره موبایل مهمان/ }),
      {
        target: { value: "123" },
      },
    );
    fireEvent.click(
      screen.getByRole("button", { name: messages.barber.manual.create }),
    );

    expect(
      (await screen.findAllByText(messages.errors.INVALID_PHONE)).length,
    ).toBeGreaterThan(0);
    await waitFor(() => expect(pushMock).not.toHaveBeenCalled());
  });
});
