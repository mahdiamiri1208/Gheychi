import { act, cleanup, waitFor, within } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_NOW } from "@/config/app";
import { messages } from "@/messages/fa";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { PersistedPublicBarberProfile } from "@/features/discovery/PersistedPublicBarberProfile";
import { LoginForm } from "@/features/auth/LoginForm";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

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

async function expectHydrationWithoutMismatch(
  element: React.ReactElement,
  onHydrated: (container: HTMLElement) => void | Promise<void>,
) {
  const container = document.createElement("div");
  document.body.appendChild(container);
  container.innerHTML = renderToString(element);
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const holder: { current: ReturnType<typeof hydrateRoot> | null } = {
    current: null,
  };
  try {
    await act(async () => {
      holder.current = hydrateRoot(container, element);
      await Promise.resolve();
    });
    const hydrationErrors = error.mock.calls.filter((args) =>
      args.some((argument) =>
        /hydration|did not match|server rendered HTML/i.test(String(argument)),
      ),
    );
    expect(hydrationErrors).toEqual([]);
    await onHydrated(container);
  } finally {
    holder.current?.unmount();
    container.remove();
    error.mockRestore();
  }
}

describe("hydration resilience", () => {
  it("hydrates phone login without markup mismatch", async () => {
    await expectHydrationWithoutMismatch(<LoginForm />, (container) => {
      expect(
        within(container).getByRole("heading", {
          name: messages.auth.loginTitle,
        }),
      ).toBeInTheDocument();
    });
  });

  it("hydrates the persisted public profile fallback without mismatch", async () => {
    await expectHydrationWithoutMismatch(
      <PersistedPublicBarberProfile barberId={DEMO_IDS.barbers.arman} />,
      async (container) => {
        await waitFor(() =>
          expect(
            within(container).getByRole("heading", {
              name: "آرمان نیک‌روش",
            }),
          ).toBeInTheDocument(),
        );
      },
    );
  });
});
