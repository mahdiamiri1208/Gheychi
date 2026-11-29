import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { tehranIso } from "@/test/time";
import { BarberScheduleView } from "./BarberScheduleView";
import { BarberWorkspaceProvider } from "./BarberWorkspaceProvider";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

beforeEach(() => {
  window.localStorage.clear();
  pushMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useClockStore.getState().setNow(tehranIso("2026-11-28", "08:00:00"));
  useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, "BARBER");
});

afterEach(cleanup);

describe("BarberScheduleView", () => {
  it("lists appointment conflicts and guards navigation with unsaved changes", async () => {
    render(
      <BarberWorkspaceProvider>
        <BarberScheduleView />
      </BarberWorkspaceProvider>,
    );

    const activeSwitches = await screen.findAllByRole("switch", {
      name: messages.barber.schedule.active,
    });
    fireEvent.click(activeSwitches[0]);
    expect(
      screen.getByText(messages.barber.schedule.unsaved),
    ).toBeInTheDocument();
    const conflictLink = await screen.findByRole("link", {
      name: /نگار احمدی/,
    });
    fireEvent.click(conflictLink);

    expect(await screen.findByRole("dialog")).toHaveTextContent(
      messages.components.dialogs.unsavedTitle,
    );
    expect(pushMock).not.toHaveBeenCalled();
  }, 15_000);
});
