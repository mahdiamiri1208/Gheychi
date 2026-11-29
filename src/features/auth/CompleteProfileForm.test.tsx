import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { saveReturnTo } from "@/utils/auth-intent";
import { CompleteProfileForm } from "./CompleteProfileForm";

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

describe("customer profile completion", () => {
  it("preserves the authentication return target after enabling the customer role", async () => {
    const user = userEvent.setup();
    useSessionStore.getState().signIn(DEMO_IDS.users.barberArman, Role.BARBER);
    saveReturnTo(routes.customer.becomeABarber);
    render(<CompleteProfileForm />);

    const name = await screen.findByLabelText(/نام نمایشی/);
    await user.type(name, "آرمان");
    await user.click(screen.getByRole("button", { name: "ذخیره پروفایل" }));

    await waitFor(() =>
      expect(replaceMock).toHaveBeenCalledWith(routes.customer.becomeABarber),
    );
  });
});
