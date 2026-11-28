"use client";

import { createMockRepositories } from "@/repositories/mock";
import { createRepositoryAdapter } from "@/repositories/adapter";
import {
  createApplicationServices,
  createServiceRepositoryBundle,
} from "@/services";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";

const adapter = createRepositoryAdapter({
  getSnapshot: () => useDemoDatabaseStore.getState().database,
  setSnapshot: (database) =>
    useDemoDatabaseStore.getState().replaceDatabase(database),
});

export const clientRepository = Object.assign(
  adapter,
  createMockRepositories(adapter),
);
export const services = createApplicationServices(
  createServiceRepositoryBundle(clientRepository),
  () => new Date(useClockStore.getState().nowIso),
);
