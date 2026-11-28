import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RequireSession } from "@/components/shared/RequireSession";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { Role } from "@/domain/types";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

const { replaceMock } = vi.hoisted(() => ({ replaceMock: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  replaceMock.mockClear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signOut();
});

afterEach(cleanup);

describe("barber route guard", () => {
  it("redirects unauthenticated visitors with a return target", async () => {
    render(
      <RequireSession role="BARBER">
        <p>فضای آرایشگر</p>
      </RequireSession>,
    );
    expect(await screen.findByRole("status")).toBeInTheDocument();
    await vi.waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith(
        expect.stringContaining("returnTo="),
      ),
    );
  });

  it("denies a session without active BARBER permission", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    render(
      <RequireSession role="BARBER">
        <p>فضای آرایشگر</p>
      </RequireSession>,
    );
    expect(
      await screen.findByRole("heading", { name: "دسترسی مجاز نیست" }),
    ).toBeInTheDocument();
  });

  it("allows an active BARBER session", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, Role.BARBER);
    render(
      <RequireSession role="BARBER">
        <p>فضای آرایشگر</p>
      </RequireSession>,
    );
    expect(await screen.findByText("فضای آرایشگر")).toBeInTheDocument();
  });
});
