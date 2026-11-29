"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import type { AdminBarberApplication } from "@/services/barber-application.service";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

interface AdminApplicationsData {
  applications: AdminBarberApplication[];
}

export type AdminApplicationsState =
  | { status: "loading" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | { status: "ready"; data: AdminApplicationsData };

export function useAdminApplications(): AdminApplicationsState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<AdminApplicationsState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };
    void database;
    void reloadToken;
    const retry = () => setReloadToken((token) => token + 1);
    const result = services.applications.listForAdmin(session);
    if (!result.ok) return { status: "error", error: result.error, retry };
    return {
      status: "ready",
      data: {
        applications: [...result.value].sort((first, second) =>
          second.submittedAt.localeCompare(first.submittedAt),
        ),
      },
    };
  }, [database, hydrated, reloadToken, session]);
}

export type AdminApplicationState =
  | { status: "loading" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | { status: "ready"; application: AdminBarberApplication | null };

export function useAdminApplication(
  applicationId: string,
): AdminApplicationState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<AdminApplicationState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };
    void database;
    void reloadToken;
    const retry = () => setReloadToken((token) => token + 1);
    const result = services.applications.getForAdmin(applicationId, session);
    if (!result.ok) return { status: "error", error: result.error, retry };
    return { status: "ready", application: result.value };
  }, [applicationId, database, hydrated, reloadToken, session]);
}
