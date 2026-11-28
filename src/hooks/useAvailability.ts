"use client";

import type { AvailabilityDay } from "@/domain/types";
import type { DomainErrorCode } from "@/domain/result";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";

export interface AvailabilityState {
  day: AvailabilityDay | null;
  error: DomainErrorCode | null;
}

export function useAvailability(input: {
  barberId: string;
  date: string | null;
  durationMinutes: number | null;
  excludeAppointmentId?: string;
}): AvailabilityState {
  useDemoDatabaseStore((state) => state.database);
  useClockStore((state) => state.nowIso);

  if (!input.date || !input.durationMinutes) {
    return { day: null, error: null };
  }
  const result = services.availability.getDay({
    barberId: input.barberId,
    date: input.date,
    durationMinutes: input.durationMinutes,
    excludeAppointmentId: input.excludeAppointmentId,
  });
  return result.ok
    ? { day: result.value, error: null }
    : { day: null, error: result.error };
}
