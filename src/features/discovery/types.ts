import type { Service, WeeklySchedule } from "@/domain/types";
import type { PublicBarber } from "@/repositories/interfaces";

export interface PublicBarberCardData {
  barber: PublicBarber;
  schedule: readonly WeeklySchedule[];
  services: readonly Service[];
  initialHoursLabel: string;
}
