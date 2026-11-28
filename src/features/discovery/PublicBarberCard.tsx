"use client";

import { TodayHours } from "@/components/shared/TodayHours";
import { BarberCard } from "@/components/shared/cards/BarberAndServiceCards";
import type { PublicBarberCardData } from "./types";

export interface PublicBarberCardProps {
  data: PublicBarberCardData;
  initialHoursLabel: string;
}

export function PublicBarberCard({
  data,
  initialHoursLabel,
}: PublicBarberCardProps) {
  return (
    <BarberCard
      barber={data.barber}
      services={data.services}
      hoursNode={
        <TodayHours
          barberId={data.barber.id}
          initialSchedule={data.schedule}
          initialLabel={initialHoursLabel}
        />
      }
    />
  );
}
