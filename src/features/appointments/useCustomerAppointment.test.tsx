import { renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { Role } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { useCustomerAppointment } from "./useCustomerAppointment";

beforeEach(() => {
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signOut();
});

describe("useCustomerAppointment ownership", () => {
  it("denies an appointment owned by another customer", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer2, Role.CUSTOMER);
    const { result } = renderHook(() =>
      useCustomerAppointment(DEMO_IDS.appointments.upcomingBooked),
    );

    await waitFor(() => expect(result.current.status).toBe("denied"));
  });

  it("loads an appointment owned by the active customer", async () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    const { result } = renderHook(() =>
      useCustomerAppointment(DEMO_IDS.appointments.upcomingBooked),
    );

    await waitFor(() => expect(result.current.status).toBe("ready"));
  });
});
