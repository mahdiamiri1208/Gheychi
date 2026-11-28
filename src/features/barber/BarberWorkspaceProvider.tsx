"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import type { BarberWorkspaceData } from "@/services/barber-workspace.service";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { useClockStore } from "@/store/clock";

interface BarberWorkspaceContextValue {
  data: BarberWorkspaceData;
  now: Date;
  refresh: () => void;
}

const BarberWorkspaceContext =
  createContext<BarberWorkspaceContextValue | null>(null);

export function BarberWorkspaceProvider({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [revision, setRevision] = useState(0);

  const snapshot = useMemo(() => {
    if (!hydrated || !session) return null;
    return services.barberWorkspace.snapshot(session.userId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- services read live Zustand state.
  }, [database, hydrated, nowIso, revision, session]);

  if (!snapshot) return <LoadingSkeleton rows={4} />;
  if (!snapshot.ok) {
    return (
      <ErrorState
        description={messages.errors[snapshot.error]}
        onRetry={() => setRevision((value) => value + 1)}
      />
    );
  }

  return (
    <BarberWorkspaceContext.Provider
      value={{
        data: snapshot.value,
        now: new Date(nowIso),
        refresh: () => setRevision((value) => value + 1),
      }}
    >
      {children}
    </BarberWorkspaceContext.Provider>
  );
}

export function useBarberWorkspace(): BarberWorkspaceContextValue {
  const context = useContext(BarberWorkspaceContext);
  if (!context) {
    throw new Error(
      "useBarberWorkspace must be used inside BarberWorkspaceProvider",
    );
  }
  return context;
}
