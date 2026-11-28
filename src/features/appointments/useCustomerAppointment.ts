"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import type { NoShowReport } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import type { AppointmentRecord } from "@/services/appointment-state";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export type CustomerAppointmentState =
  | { status: "loading" }
  | { status: "notFound" }
  | { status: "denied" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | {
      status: "ready";
      data: {
        record: AppointmentRecord;
        noShowReport: NoShowReport | null;
        customerId: string;
      };
    };

export function useCustomerAppointment(
  appointmentId: string,
): CustomerAppointmentState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<CustomerAppointmentState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };

    // The service adapter reads the live store; these dependencies refresh it.
    void database;
    void reloadToken;

    const retry = () => setReloadToken((token) => token + 1);
    if (!appointmentId) return { status: "notFound" };

    const customerResult = services.customerProfiles.getByUserId(
      session.userId,
    );
    if (!customerResult.ok) {
      return { status: "error", error: customerResult.error, retry };
    }
    const customer = customerResult.value;
    if (!customer) return { status: "notFound" };

    const recordResult = services.appointments.getWithState(appointmentId);
    if (!recordResult.ok) {
      if (recordResult.error === "NOT_FOUND") return { status: "notFound" };
      return { status: "error", error: recordResult.error, retry };
    }
    if (recordResult.value.appointment.customerId !== customer.id) {
      return { status: "denied" };
    }

    const reportResult =
      services.noShowReviews.getByAppointmentId(appointmentId);
    if (!reportResult.ok) {
      return { status: "error", error: reportResult.error, retry };
    }

    return {
      status: "ready",
      data: {
        record: recordResult.value,
        noShowReport: reportResult.value,
        customerId: customer.id,
      },
    };
  }, [appointmentId, database, hydrated, reloadToken, session]);
}
