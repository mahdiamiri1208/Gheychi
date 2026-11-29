import { beforeEach, describe, expect, it } from "vitest";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { policy } from "@/config/policy";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { services } from "@/services/client";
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
  beginReauthentication,
  completeVerifiedReauthentication,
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

describe("reauthentication", () => {
  it("keeps returnTo and refreshes session roles only after a fresh OTP verification", () => {
    const database = structuredClone(useDemoDatabaseStore.getState().database);
    const account = database.users.find(
      (user) => user.id === DEMO_IDS.users.customer1,
    );
    if (!account) throw new Error("Missing customer");
    account.roles = [Role.CUSTOMER, Role.BARBER];
    useDemoDatabaseStore.getState().replaceDatabase(database);
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    saveReturnTo(routes.barber.dashboard);

    expect(beginReauthentication(routes.barber.dashboard).ok).toBe(true);
    expect(readReturnTo()).toBe(routes.barber.dashboard);
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);
    expect(services.auth.verifyOtp("09121000001", "000000").ok).toBe(false);
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);
    expect(services.auth.verifyOtp("09121000001", policy.MOCK_OTP).ok).toBe(
      true,
    );
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);

    const completed = completeVerifiedReauthentication("09121000001");
    expect(completed.ok).toBe(true);
    if (!completed.ok) return;
    expect(completed.value.activeRole).toBe(Role.BARBER);
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
      Role.BARBER,
    ]);
    expect(readPostAuthDestination(completed.value.activeRole)).toBe(
      routes.barber.dashboard,
    );
  });

  it("rejects another account's phone without changing the active session", () => {
    const database = structuredClone(useDemoDatabaseStore.getState().database);
    const account = database.users.find(
      (user) => user.id === DEMO_IDS.users.customer1,
    );
    if (!account) throw new Error("Missing customer");
    account.roles = [Role.CUSTOMER, Role.BARBER];
    useDemoDatabaseStore.getState().replaceDatabase(database);
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);

    expect(completeVerifiedReauthentication("09121000002")).toEqual({
      ok: false,
      error: "ACCESS_DENIED",
    });
    expect(useSessionStore.getState().session?.activeSessionRoles).toEqual([
      Role.CUSTOMER,
    ]);
  });

  it("does not start a reauthentication challenge when no new role is waiting", () => {
    useSessionStore.getState().signIn(DEMO_IDS.users.customer1, Role.CUSTOMER);
    expect(beginReauthentication(routes.customer.applications)).toEqual({
      ok: false,
      error: "REAUTHENTICATION_REQUIRED",
    });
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
