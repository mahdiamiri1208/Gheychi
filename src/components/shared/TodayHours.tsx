"use client";

import { Clock3 } from "lucide-react";
import { useMemo } from "react";
import type { WeeklySchedule } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { cn } from "@/utils/cn";
import { todayHoursLabel } from "@/utils/schedule";

export interface TodayHoursProps {
  barberId: string;
  initialSchedule: readonly WeeklySchedule[];
  initialLabel: string;
  className?: string;
}

export function TodayHours({
  barberId,
  initialSchedule,
  initialLabel,
  className,
}: TodayHoursProps) {
  const hydrated = useHydrated();
  const nowIso = useClockStore((state) => state.nowIso);
  const schedules = useDemoDatabaseStore((state) => state.database.schedules);
  const label = useMemo(() => {
    if (!hydrated) return initialLabel;
    const current = schedules.filter((entry) => entry.barberId === barberId);
    return todayHoursLabel(
      current.length ? current : initialSchedule,
      new Date(nowIso),
    );
  }, [barberId, hydrated, initialLabel, initialSchedule, nowIso, schedules]);

  return (
    <p
      className={cn(
        "flex items-center gap-1.5 text-sm text-text-muted",
        className,
      )}
    >
      <Clock3 aria-hidden="true" className="size-4 shrink-0 text-indigo-600" />
      <span>{label}</span>
    </p>
  );
}
