"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_NOW, DEMO_STORE_VERSION } from "@/config/app";
import { persistedJsonStorage } from "./persistence";

interface ClockStore {
  nowIso: string;
  mode: "real" | "manual";
  setNow: (iso: string) => void;
  advanceMinutes: (minutes: number) => void;
  resetToReal: () => void;
  jumpToDemo: () => void;
  tick: () => void;
}

export const useClockStore = create<ClockStore>()(
  persist(
    (set, get) => ({
      nowIso: new Date().toISOString(),
      mode: "real",
      setNow: (iso) => {
        const date = new Date(iso);
        if (!Number.isNaN(date.getTime()))
          set({ nowIso: date.toISOString(), mode: "manual" });
      },
      advanceMinutes: (minutes) => {
        const next = new Date(
          new Date(get().nowIso).getTime() + minutes * 60_000,
        );
        set({ nowIso: next.toISOString(), mode: "manual" });
      },
      resetToReal: () =>
        set({ nowIso: new Date().toISOString(), mode: "real" }),
      jumpToDemo: () => set({ nowIso: DEMO_NOW, mode: "manual" }),
      tick: () => {
        if (get().mode === "real") set({ nowIso: new Date().toISOString() });
      },
    }),
    {
      name: "gheychi-clock",
      version: DEMO_STORE_VERSION,
      storage: persistedJsonStorage,
      skipHydration: true,
      migrate: () => ({ nowIso: DEMO_NOW, mode: "manual" }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<ClockStore> | undefined;
        return persisted && typeof persisted.nowIso === "string"
          ? {
              ...currentState,
              nowIso: persisted.nowIso,
              mode: persisted.mode === "manual" ? "manual" : "real",
            }
          : currentState;
      },
    },
  ),
);
