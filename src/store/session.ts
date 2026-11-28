"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEMO_STORE_VERSION } from "@/config/app";
import { Role, type MockSession } from "@/domain/types";
import { useDemoDatabaseStore } from "./database";
import { persistedJsonStorage } from "./persistence";
import { clearAuthSessionStorage } from "@/utils/auth-intent";

interface SessionStore {
  session: MockSession | null;
  signIn: (userId: string, activeRole?: Role) => void;
  switchAccount: (userId: string, activeRole?: Role) => void;
  switchActiveRole: (role: Role) => void;
  reauthenticate: () => void;
  signOut: () => void;
}

function sessionFor(userId: string, activeRole?: Role): MockSession | null {
  const user = useDemoDatabaseStore
    .getState()
    .database.users.find((candidate) => candidate.id === userId);
  if (!user) return null;
  const activeSessionRoles =
    activeRole && user.roles.includes(activeRole)
      ? [activeRole]
      : [...user.roles];
  return { userId, activeSessionRoles, authenticated: true };
}

export const useSessionStore = create<SessionStore>()(
  persist(
    (set, get) => ({
      session: null,
      signIn: (userId, activeRole) =>
        set({ session: sessionFor(userId, activeRole) }),
      switchAccount: (userId, activeRole) =>
        set({ session: sessionFor(userId, activeRole) }),
      switchActiveRole: (role) => {
        const current = get().session;
        if (!current) return;
        const next = sessionFor(current.userId, role);
        if (next) set({ session: next });
      },
      reauthenticate: () => {
        const current = get().session;
        if (!current) return;
        const user = useDemoDatabaseStore
          .getState()
          .database.users.find((candidate) => candidate.id === current.userId);
        if (!user) return;
        set({ session: { ...current, activeSessionRoles: [...user.roles] } });
      },
      signOut: () => {
        clearAuthSessionStorage();
        set({ session: null });
      },
    }),
    {
      name: "gheychi-session",
      version: DEMO_STORE_VERSION,
      storage: persistedJsonStorage,
      skipHydration: true,
      migrate: () => ({ session: null }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as
          { session?: MockSession | null } | undefined;
        return persisted && "session" in persisted
          ? { ...currentState, session: persisted.session ?? null }
          : currentState;
      },
    },
  ),
);
