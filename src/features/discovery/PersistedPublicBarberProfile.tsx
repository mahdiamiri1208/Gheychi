"use client";

import { Scissors } from "lucide-react";
import { useMemo } from "react";
import { TodayHours } from "@/components/shared/TodayHours";
import {
  EmptyState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { buildPublicBarberCatalog } from "@/services/barber.service";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { isoInTehran } from "@/utils/time";
import { todayHoursLabel } from "@/utils/schedule";
import { BookingIsland } from "./BookingIsland";

export function PersistedPublicBarberProfile({
  barberId,
}: {
  barberId: string;
}) {
  const hydrated = useHydrated();
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const entry = useMemo(() => {
    if (!hydrated) return null;
    return (
      buildPublicBarberCatalog(database).find(
        (candidate) => candidate.barber.id === barberId,
      ) ?? null
    );
  }, [barberId, database, hydrated]);

  if (!hydrated) return <LoadingSkeleton rows={4} />;
  if (!entry) {
    return (
      <EmptyState
        title={messages.common.notFound}
        description={messages.common.notFoundDescription}
        icon={<Scissors aria-hidden="true" className="size-6" />}
      />
    );
  }

  const now = new Date(nowIso);
  const hoursLabel = todayHoursLabel(entry.schedule, now);
  const initials = entry.barber.name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join(" ");

  return (
    <div className="space-y-8">
      <header className="surface-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
        <div
          aria-hidden="true"
          className="inline-flex size-20 shrink-0 items-center justify-center rounded-3xl bg-indigo-100 text-2xl font-bold text-indigo-900"
        >
          {initials}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2 text-peach-700">
            <Scissors aria-hidden="true" className="size-5" />
            <span className="text-xs font-semibold text-indigo-700">
              {messages.nav.barber}
            </span>
          </div>
          <h1 className="break-words text-2xl font-bold sm:text-3xl">
            {entry.barber.name}
          </h1>
          <TodayHours
            barberId={entry.barber.id}
            initialSchedule={entry.schedule}
            initialLabel={hoursLabel}
          />
          <p className="max-w-2xl text-sm leading-7 text-text-muted">
            {messages.routes.barber.description}
          </p>
        </div>
      </header>
      <BookingIsland
        barberId={entry.barber.id}
        services={entry.services}
        initialToday={isoInTehran(now).slice(0, 10)}
      />
    </div>
  );
}
