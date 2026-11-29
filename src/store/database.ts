"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_STORE_VERSION } from "@/config/app";
import type { DemoDatabase } from "@/domain/types";
import { createSeedDatabase } from "@/mocks/seed";
import { persistedJsonStorage } from "./persistence";
import { isDemoDatabase } from "./validation";

interface DemoDatabaseStore {
  database: DemoDatabase;
  replaceDatabase: (database: DemoDatabase) => void;
  resetDatabase: () => void;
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
