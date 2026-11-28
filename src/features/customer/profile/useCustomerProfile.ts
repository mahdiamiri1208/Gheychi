"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import type { Customer, User } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export type CustomerProfileState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | { status: "ready"; data: { customer: Customer; user: User } };

export function useCustomerProfile(): CustomerProfileState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<CustomerProfileState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };

    // The service adapter reads the live store; these dependencies refresh it.
    void database;
    void reloadToken;

    const retry = () => setReloadToken((token) => token + 1);
    const userResult = services.auth.findById(session.userId);
    if (!userResult.ok) {
      return { status: "error", error: userResult.error, retry };
    }
    const user = userResult.value;
    if (!user) return { status: "empty" };

    const customerResult = services.customerProfiles.getByUserId(
      session.userId,
    );
    if (!customerResult.ok) {
      return { status: "error", error: customerResult.error, retry };
    }
    const customer = customerResult.value;
    if (!customer) return { status: "empty" };

    return { status: "ready", data: { customer, user } };
  }, [database, hydrated, reloadToken, session]);
}
