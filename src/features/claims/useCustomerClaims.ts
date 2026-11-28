"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import type { Appointment } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export type CustomerClaimsState =
  | { status: "loading" }
  | { status: "profile_required" }
  | { status: "empty" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | { status: "ready"; appointments: Appointment[] };

export function useCustomerClaims(): CustomerClaimsState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<CustomerClaimsState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };

    // The service adapter reads the live stores; these dependencies refresh it.
    void database;
    void nowIso;
    void reloadToken;

    const retry = () => setReloadToken((token) => token + 1);

    try {
      const result = services.claims.listClaimable(session.userId);
      if (!result.ok) {
        return result.error === "PROFILE_REQUIRED"
          ? { status: "profile_required" }
          : { status: "error", error: result.error, retry };
      }

      return result.value.length === 0
        ? { status: "empty" }
        : { status: "ready", appointments: result.value };
    } catch {
      return { status: "error", error: "INVALID_INPUT", retry };
    }
  }, [database, hydrated, nowIso, reloadToken, session]);
}
