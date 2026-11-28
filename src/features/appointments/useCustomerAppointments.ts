"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import {
  ApplicationStatus,
  BookingSource,
  ClaimStatus,
  type BarberApplication,
  type Customer,
} from "@/domain/types";
import { isActiveAppointment } from "@/domain/policies";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { normalizePhone } from "@/utils/phone";
import { appointmentStartAt } from "@/utils/time";
import type { CustomerAppointmentEntry } from "./customer-appointments";

export interface CustomerAppointmentsData {
  customer: Customer;
  entries: CustomerAppointmentEntry[];
  pendingClaimCount: number;
  applicationDecision: BarberApplication | null;
}

export type CustomerAppointmentsState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error"; error: DomainErrorCode; retry: () => void }
  | { status: "ready"; data: CustomerAppointmentsData };

export function useCustomerAppointments(): CustomerAppointmentsState {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [reloadToken, setReloadToken] = useState(0);

  return useMemo<CustomerAppointmentsState>(() => {
    if (!hydrated || !session?.authenticated) return { status: "loading" };

    // The service adapter reads the live store; these dependencies refresh it.
    void database;
    void reloadToken;

    const retry = () => setReloadToken((token) => token + 1);
    const customerResult = services.customerProfiles.getByUserId(
      session.userId,
    );
    if (!customerResult.ok) {
      return { status: "error", error: customerResult.error, retry };
    }
    const customer = customerResult.value;
    if (!customer) return { status: "empty" };

    const userResult = services.auth.findById(session.userId);
    if (!userResult.ok) {
      return { status: "error", error: userResult.error, retry };
    }
    const user = userResult.value;
    if (!user) return { status: "empty" };

    const appointmentsResult = services.appointments.listByCustomerId(
      customer.id,
    );
    if (!appointmentsResult.ok) {
      return { status: "error", error: appointmentsResult.error, retry };
    }

    const reportsResult = services.noShowReviews.list();
    if (!reportsResult.ok) {
      return { status: "error", error: reportsResult.error, retry };
    }
    const reportsByAppointment = new Map(
      reportsResult.value.map((report) => [report.appointmentId, report]),
    );

    const entries: CustomerAppointmentEntry[] = [];
    for (const appointment of appointmentsResult.value) {
      const recordResult = services.appointments.getWithState(appointment.id);
      if (!recordResult.ok) {
        return { status: "error", error: recordResult.error, retry };
      }
      entries.push({
        record: recordResult.value,
        noShowReport: reportsByAppointment.get(appointment.id) ?? null,
      });
    }

    const now = new Date(nowIso);
    const claimsResult = services.claims.listByUserId(session.userId);
    if (!claimsResult.ok) {
      return { status: "error", error: claimsResult.error, retry };
    }
    let pendingClaimCount = 0;
    if (user.phoneVerified) {
      for (const claim of claimsResult.value) {
        if (claim.status !== ClaimStatus.PENDING) continue;
        const appointmentResult = services.appointments.getById(
          claim.appointmentId,
        );
        if (!appointmentResult.ok) {
          if (appointmentResult.error === "NOT_FOUND") continue;
          return { status: "error", error: appointmentResult.error, retry };
        }
        const appointment = appointmentResult.value;
        if (
          !appointment ||
          appointment.customerId !== null ||
          appointment.bookingSource !== BookingSource.BARBER ||
          !isActiveAppointment(appointment) ||
          appointmentStartAt(appointment).getTime() < now.getTime() ||
          normalizePhone(appointment.guestPhone ?? "") !==
            normalizePhone(customer.phone)
        ) {
          continue;
        }
        pendingClaimCount += 1;
      }
    }

    const applicationsResult = services.applications.listByUserId(
      session.userId,
    );
    if (!applicationsResult.ok) {
      return { status: "error", error: applicationsResult.error, retry };
    }
    const applicationDecision =
      applicationsResult.value
        .filter(
          (application) =>
            application.status === ApplicationStatus.APPROVED ||
            application.status === ApplicationStatus.REJECTED,
        )
        .filter((application) => application.reviewedAt !== null)
        .sort((first, second) =>
          (second.reviewedAt ?? "").localeCompare(first.reviewedAt ?? ""),
        )[0] ?? null;

    return {
      status: "ready",
      data: {
        customer,
        entries,
        pendingClaimCount,
        applicationDecision,
      },
    };
  }, [database, hydrated, nowIso, reloadToken, session]);
}
