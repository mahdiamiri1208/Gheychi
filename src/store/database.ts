"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_STORE_VERSION } from "@/config/app";
import { isWeekDay } from "@/domain/weekday";
import type { DemoDatabase } from "@/domain/types";
import { createSeedDatabase } from "@/mocks/seed";
import { persistedJsonStorage } from "./persistence";

interface DemoDatabaseStore {
  database: DemoDatabase;
  replaceDatabase: (database: DemoDatabase) => void;
  resetDatabase: () => void;
}

function isDemoDatabase(value: unknown): value is DemoDatabase {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<DemoDatabase>;
  return (
    Array.isArray(candidate.users) &&
    Array.isArray(candidate.customers) &&
    Array.isArray(candidate.barbers) &&
    Array.isArray(candidate.services) &&
    Array.isArray(candidate.appointments) &&
    Array.isArray(candidate.appointmentInternalStates) &&
    Array.isArray(candidate.schedules) &&
    candidate.schedules.every(
      (schedule) =>
        schedule &&
        typeof schedule.barberId === "string" &&
        isWeekDay(schedule.day),
    ) &&
    Array.isArray(candidate.blockedTimes) &&
    Array.isArray(candidate.applications) &&
    Array.isArray(candidate.claims) &&
    Array.isArray(candidate.ratings) &&
    Array.isArray(candidate.noShowReports) &&
    Array.isArray(candidate.otpChallenges) &&
    Array.isArray(candidate.historicalConfirmations)
  );
}

export const useDemoDatabaseStore = create<DemoDatabaseStore>()(
  persist(
    (set) => ({
      database: createSeedDatabase(),
      replaceDatabase: (database) =>
        set({ database: structuredClone(database) }),
      resetDatabase: () => set({ database: createSeedDatabase() }),
    }),
    {
      name: "gheychi-demo-database",
      version: DEMO_STORE_VERSION,
      storage: persistedJsonStorage,
      skipHydration: true,
      migrate: () => ({ database: createSeedDatabase() }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as { database?: unknown } | undefined;
        return isDemoDatabase(persisted?.database)
          ? { ...currentState, database: persisted.database }
          : currentState;
      },
    },
  ),
);
