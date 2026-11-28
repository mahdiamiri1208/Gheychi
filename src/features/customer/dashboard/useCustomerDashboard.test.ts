import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/app";
import { Role } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { useCustomerDashboard } from "./useCustomerDashboard";

function signIn(userId: string) {
  useSessionStore.getState().signIn(userId, Role.CUSTOMER);
}

describe("useCustomerDashboard", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
    useClockStore.getState().setNow(DEMO_NOW);
  });

  it("selects the next active future appointment chronologically", async () => {
    signIn(DEMO_IDS.users.customer1);
    const { result } = renderHook(() => useCustomerDashboard());

    await waitFor(() => expect(result.current.state?.status).toBe("ready"));
    if (result.current.state?.status !== "ready") return;

    expect(result.current.state.data.nextAppointment?.id).toBe(
      DEMO_IDS.appointments.confirmationNotRequired,
    );
    expect(
      result.current.state.data.upcoming.map((appointment) => appointment.id),
    ).toEqual([
      DEMO_IDS.appointments.confirmationNotRequired,
      DEMO_IDS.appointments.upcomingBooked,
    ]);
    expect(
      result.current.state.data.actions.map((action) => action.kind),
    ).toEqual(["claim"]);
  });

  it("includes only relevant pending no-show and historical confirmation actions", async () => {
    signIn(DEMO_IDS.users.customer2);
    const { result } = renderHook(() => useCustomerDashboard());

    await waitFor(() => expect(result.current.state?.status).toBe("ready"));
    if (result.current.state?.status !== "ready") return;

    expect(
      result.current.state.data.actions.map((action) => action.kind),
    ).toEqual(["noShow", "confirmation"]);
    expect(result.current.state.data.nextAppointment?.id).toBe(
      DEMO_IDS.appointments.claimedGuest,
    );
  });

  it("does not create action-required items from unrelated or decided records", async () => {
    signIn(DEMO_IDS.users.customer3);
    const { result } = renderHook(() => useCustomerDashboard());

    await waitFor(() => expect(result.current.state?.status).toBe("ready"));
    if (result.current.state?.status !== "ready") return;

    expect(result.current.state.data.actions).toEqual([]);
  });
});
