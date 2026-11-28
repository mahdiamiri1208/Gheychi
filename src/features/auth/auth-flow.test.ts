import { beforeEach, describe, expect, it } from "vitest";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import {
  clearReturnTo,
  LAST_BOOKING_STORAGE_KEY,
  readReturnTo,
  saveBookingIntent,
  saveReturnTo,
} from "@/utils/auth-intent";
import {
  enableCustomerRole,
  readPostAuthDestination,
  signInVerifiedAccount,
} from "./auth-flow";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signOut();
});

describe("auth account resolution", () => {
  it("preserves an admin account and opens its requested workspace", () => {
    const result = signInVerifiedAccount("09121000000");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.user.roles).toEqual([Role.ADMIN]);
    expect(result.value.activeRole).toBe(Role.ADMIN);
    expect(readPostAuthDestination(result.value.activeRole)).toBe(
      routes.admin.dashboard,
    );
  });

  it("does not grant CUSTOMER to a barber until profile creation", () => {
    saveBookingIntent({ barberId: DEMO_IDS.barbers.arman });
    const result = signInVerifiedAccount("09121000009");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.user.roles).toEqual([Role.BARBER]);
    expect(result.value.activeRole).toBe(Role.BARBER);

    const enabled = enableCustomerRole(result.value.user.id);
    expect(enabled.ok).toBe(true);
    if (enabled.ok) expect(enabled.value.roles).toContain(Role.CUSTOMER);
  });

  it("creates a verified customer account for an unknown phone", () => {
    const result = signInVerifiedAccount("09123456789");
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.value.user).toMatchObject({
      id: "user-09123456789",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    });
    expect(result.value.activeRole).toBe(Role.CUSTOMER);
  });
});

describe("sign out", () => {
  it("clears booking and authentication resume state", () => {
    saveBookingIntent({ barberId: DEMO_IDS.barbers.arman });
    saveReturnTo(routes.customer.dashboard);
    window.sessionStorage.setItem(LAST_BOOKING_STORAGE_KEY, "apt-test");
    window.sessionStorage.setItem("gheychi-auth-phone", "09121000001");
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);

    useSessionStore.getState().signOut();

    expect(useSessionStore.getState().session).toBeNull();
    expect(readReturnTo()).toBeNull();
    expect(window.sessionStorage.getItem(LAST_BOOKING_STORAGE_KEY)).toBeNull();
    expect(window.sessionStorage.getItem("gheychi-auth-phone")).toBeNull();
    clearReturnTo();
  });
});
