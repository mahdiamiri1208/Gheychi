"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import type { Barber, BarberApplication, User } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export interface BarberApplicationsData {
  user: User;
  barber: Barber | null;
  applications: BarberApplication[];
}

export type BarberApplicationsState =
  | { status: "loading" }
  | {
      status: "error";
      error: DomainErrorCode;
      retry: () => void;
    }
  | { status: "ready"; data: BarberApplicationsData };

export function useBarberApplications(): BarberApplicationsState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<BarberApplicationsState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };
    void database;
    void reloadToken;
    const retry = () => setReloadToken((token) => token + 1);

    const user = services.auth.findById(session.userId);
    if (!user.ok) return { status: "error", error: user.error, retry };
    if (!user.value) return { status: "error", error: "NOT_FOUND", retry };

    const barber = services.barbers.getByUserId(session.userId);
    if (!barber.ok) return { status: "error", error: barber.error, retry };

    const applications = services.applications.listForUser(session);
    if (!applications.ok) {
      return { status: "error", error: applications.error, retry };
    }

    return {
      status: "ready",
      data: {
        user: user.value,
        barber: barber.value,
        applications: [...applications.value].sort((first, second) =>
          second.submittedAt.localeCompare(first.submittedAt),
        ),
      },
    };
  }, [database, hydrated, reloadToken, session]);
}
