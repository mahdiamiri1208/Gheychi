"use client";

import { useMemo, useState } from "react";
import type { DomainErrorCode } from "@/domain/result";
import {
  BookingSource,
  NoShowReviewStatus,
  type Appointment,
  type Customer,
} from "@/domain/types";
import { isActiveAppointment } from "@/domain/policies";
import { isHistoricalConfirmationActive } from "@/domain/policies/shared";
import { useHydrated } from "@/hooks/useHydrated";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { formatJalaliDate } from "@/utils/jalali";
import { normalizePhone } from "@/utils/phone";
import { appointmentStartAt, isoInTehran } from "@/utils/time";

export type DashboardActionKind =
  "noShow" | "claim" | "confirmation" | "application";

export interface DashboardAction {
  id: string;
  kind: DashboardActionKind;
  label: string;
  description: string;
  href: string;
}

export interface CustomerDashboardData {
  customer: Customer;
  nextAppointment: Appointment | null;
  upcoming: Appointment[];
  actions: DashboardAction[];
}

export type CustomerDashboardState =
  | { status: "ready"; data: CustomerDashboardData }
  | { status: "error"; error: DomainErrorCode };

function compareAppointments(a: Appointment, b: Appointment): number {
  return a.date.localeCompare(b.date) || a.time.localeCompare(b.time);
}

function appointmentDescription(appointment: Appointment): string {
  return `${appointment.barberName} · ${formatJalaliDate(appointment.date)}`;
}

export function useCustomerDashboard(): {
  hydrated: boolean;
  state: CustomerDashboardState | null;
  retry: () => void;
} {
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const [reloadToken, setReloadToken] = useState(0);

  const state = useMemo<CustomerDashboardState | null>(() => {
    void database;
    void reloadToken;
    if (!hydrated || !session?.authenticated) return null;

    const customerResult = services.customerProfiles.getByUserId(
      session.userId,
    );
    if (!customerResult.ok)
      return { status: "error", error: customerResult.error };
    const customer = customerResult.value;
    if (!customer) return { status: "error", error: "PROFILE_REQUIRED" };

    const appointmentsResult = services.appointments.listByCustomerId(
      customer.id,
    );
    if (!appointmentsResult.ok) {
      return { status: "error", error: appointmentsResult.error };
    }

    const now = new Date(nowIso);
    const upcoming = appointmentsResult.value
      .filter(
        (appointment) =>
          isActiveAppointment(appointment) &&
          appointmentStartAt(appointment).getTime() >= now.getTime(),
      )
      .sort(compareAppointments);

    const actions: DashboardAction[] = [];
    const ownedAppointments = appointmentsResult.value;

    const noShowResult = services.noShowReviews.listByStatus(
      NoShowReviewStatus.PENDING_CUSTOMER,
    );
    if (!noShowResult.ok) {
      return { status: "error", error: noShowResult.error };
    }
    for (const report of noShowResult.value) {
      const appointment = ownedAppointments.find(
        (candidate) =>
          candidate.id === report.appointmentId &&
          candidate.customerId === customer.id &&
          candidate.status === "NO_SHOW",
      );
      if (!appointment) continue;
      actions.push({
        id: `no-show-${report.id}`,
        kind: "noShow",
        label: messages.customer.pendingNoShow,
        description: appointmentDescription(appointment),
        href: routes.customer.noShowResponse(appointment.id),
      });
    }

    const claimsResult = services.claims.listByUserId(session.userId);
    if (!claimsResult.ok) {
      return { status: "error", error: claimsResult.error };
    }
    for (const claim of claimsResult.value) {
      if (claim.status !== "PENDING") continue;
      const appointmentResult = services.appointments.getById(
        claim.appointmentId,
      );
      if (!appointmentResult.ok) {
        return { status: "error", error: appointmentResult.error };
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
      actions.push({
        id: `claim-${claim.appointmentId}`,
        kind: "claim",
        label: messages.customer.pendingClaim,
        description: appointmentDescription(appointment),
        href: routes.customer.claims,
      });
    }

    for (const appointment of ownedAppointments) {
      if (
        appointment.confirmationStatus !== "PENDING" ||
        (appointment.status !== "BOOKED" && appointment.status !== "ARRIVED") ||
        appointmentStartAt(appointment).getTime() < now.getTime()
      ) {
        continue;
      }
      const recordResult = services.appointments.getWithState(appointment.id);
      if (!recordResult.ok) {
        return { status: "error", error: recordResult.error };
      }
      const internalState = recordResult.value.internalState;
      const activeConfirmation = isHistoricalConfirmationActive(
        appointment.confirmationStatus,
        {
          appointmentId: appointment.id,
          code: internalState.confirmationCode ?? "",
          expiresAt: internalState.confirmationExpiresAt ?? "",
          attempts: internalState.confirmationAttempts,
        },
        now,
      );
      if (!activeConfirmation.ok) continue;
      actions.push({
        id: `confirmation-${appointment.id}`,
        kind: "confirmation",
        label: messages.customer.pendingConfirmation,
        description: appointmentDescription(appointment),
        href: routes.historicalConfirmation(appointment.id),
      });
    }

    const applicationsResult = services.applications.listByUserId(
      session.userId,
    );
    if (!applicationsResult.ok) {
      return { status: "error", error: applicationsResult.error };
    }
    const latestDecision = applicationsResult.value
      .filter(
        (application) =>
          application.reviewedAt !== null && application.status !== "PENDING",
      )
      .sort((a, b) =>
        (b.reviewedAt ?? "").localeCompare(a.reviewedAt ?? ""),
      )[0];
    if (latestDecision?.reviewedAt) {
      actions.push({
        id: `application-${latestDecision.id}`,
        kind: "application",
        label: messages.customer.applicationDecision,
        description: `${messages.statuses.application[latestDecision.status]} · ${formatJalaliDate(isoInTehran(new Date(latestDecision.reviewedAt)).slice(0, 10))}`,
        href: routes.customer.applications,
      });
    }

    return {
      status: "ready",
      data: {
        customer,
        nextAppointment: upcoming[0] ?? null,
        upcoming,
        actions,
      },
    };
  }, [database, hydrated, nowIso, reloadToken, session]);

  return {
    hydrated,
    state,
    retry: () => setReloadToken((token) => token + 1),
  };
}
