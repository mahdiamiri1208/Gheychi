import { beforeEach, describe, expect, it } from "vitest";
import { DEMO_NOW, DEMO_STORE_VERSION } from "@/config/app";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { useClockStore } from "./clock";
import { useDemoDatabaseStore } from "./database";
import { useSessionStore } from "./session";

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
  useSessionStore.getState().signOut();
  useClockStore.getState().setNow(DEMO_NOW);
});

describe("persisted demo data recovery", () => {
  it("accepts a valid versioned database", async () => {
    const database = createSeedDatabase();
    window.localStorage.setItem(
      "gheychi-demo-database",
      JSON.stringify({ state: { database }, version: DEMO_STORE_VERSION }),
    );

    await useDemoDatabaseStore.persist.rehydrate();

    expect(useDemoDatabaseStore.getState().database).toEqual(database);
  });

  it("resets corrupted nested records to the deterministic seed", async () => {
    const database = createSeedDatabase();
    window.localStorage.setItem(
      "gheychi-demo-database",
      JSON.stringify({
        state: { database: { ...database, users: [null] } },
        version: DEMO_STORE_VERSION,
      }),
    );

    await useDemoDatabaseStore.persist.rehydrate();

    expect(useDemoDatabaseStore.getState().database).toEqual(
      createSeedDatabase(),
    );
  });

  it("recovers from malformed JSON and legacy versions", async () => {
    const changed = createSeedDatabase();
    changed.users[0].phone = "09120000000";
    window.localStorage.setItem("gheychi-demo-database", "{");

    await useDemoDatabaseStore.persist.rehydrate();
    expect(useDemoDatabaseStore.getState().database).toEqual(
      createSeedDatabase(),
    );

    useDemoDatabaseStore.getState().replaceDatabase(changed);
    window.localStorage.setItem(
      "gheychi-demo-database",
      JSON.stringify({
        state: { database: changed },
        version: DEMO_STORE_VERSION - 1,
      }),
    );
    await useDemoDatabaseStore.persist.rehydrate();
    expect(useDemoDatabaseStore.getState().database).toEqual(
      createSeedDatabase(),
    );
  });

  it("rejects a persisted session that escalates beyond account roles", async () => {
    window.localStorage.setItem(
      "gheychi-session",
      JSON.stringify({
        state: {
          session: {
            userId: DEMO_IDS.users.customer1,
            activeSessionRoles: ["ADMIN"],
            authenticated: true,
          },
        },
        version: DEMO_STORE_VERSION,
      }),
    );

    await useSessionStore.persist.rehydrate();

    expect(useSessionStore.getState().session).toBeNull();
  });

  it("rejects an invalid persisted clock value", async () => {
    window.localStorage.setItem(
      "gheychi-clock",
      JSON.stringify({
        state: { nowIso: "not-a-date", mode: "manual" },
        version: DEMO_STORE_VERSION,
      }),
    );

    await useClockStore.persist.rehydrate();

    expect(useClockStore.getState().nowIso).toBe(
      new Date(DEMO_NOW).toISOString(),
    );
    expect(useClockStore.getState().mode).toBe("manual");
  });
});
