import type { DemoDatabase, WeeklySchedule } from "../domain/types";

export function getWeeklySchedules(
  database: DemoDatabase,
  barberId: string,
): WeeklySchedule[] | null {
  if (!database.barbers.some((barber) => barber.id === barberId)) return null;
  return database.schedules
    .filter((schedule) => schedule.barberId === barberId)
    .sort((a, b) => a.day - b.day);
}
