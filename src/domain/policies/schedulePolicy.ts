import { WEEK_DAYS, WEEK_DAY_COUNT, isWeekDay } from "@/domain/weekday";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { Appointment, WeekDay, WeeklySchedule } from "@/domain/types";
import {
  isActiveAppointment,
  isAppointmentOnWeekday,
  isValidAppointmentInterval,
  validateWorkInterval,
} from "./shared";

export function findScheduleConflicts(
  schedule: WeeklySchedule,
  appointments: readonly Appointment[],
): Appointment[] {
  return appointments.filter(
    (appointment) =>
      isActiveAppointment(appointment) &&
      appointment.barberId === schedule.barberId &&
      isAppointmentOnWeekday(appointment, schedule.day) &&
      (!schedule.active ||
        !isValidAppointmentInterval(appointment) ||
        appointment.time < schedule.startTime ||
        appointment.endTime > schedule.endTime),
  );
}

export function validateWeeklySchedule(
  schedule: WeeklySchedule,
  appointments: readonly Appointment[],
): Result<WeeklySchedule, DomainErrorCode> {
  if (!schedule.barberId || !isWeekDay(schedule.day))
    return err("SCHEDULE_INVALID");
  if (!schedule.active) {
    return findScheduleConflicts(schedule, appointments).length
      ? err("SCHEDULE_CONFLICT")
      : ok(schedule);
  }

  const intervalResult = validateWorkInterval(
    schedule.startTime,
    schedule.endTime,
    "SCHEDULE_INVALID",
  );
  if (!intervalResult.ok) return intervalResult;

  return findScheduleConflicts(schedule, appointments).length
    ? err("SCHEDULE_CONFLICT")
    : ok(schedule);
}

export function validateWeeklySchedules(
  schedules: readonly WeeklySchedule[],
  appointments: readonly Appointment[],
): Result<readonly WeeklySchedule[], DomainErrorCode> {
  if (schedules.length !== WEEK_DAY_COUNT) return err("SCHEDULE_INVALID");
  const barberIds = new Set(schedules.map((schedule) => schedule.barberId));
  if (barberIds.size !== 1 || !schedules[0]?.barberId)
    return err("SCHEDULE_INVALID");

  const days = new Set<WeekDay>();
  for (const schedule of schedules) {
    if (days.has(schedule.day)) return err("SCHEDULE_INVALID");
    days.add(schedule.day);
    const result = validateWeeklySchedule(schedule, appointments);
    if (!result.ok) return result;
  }
  if (!WEEK_DAYS.every((day) => days.has(day))) return err("SCHEDULE_INVALID");
  return ok([...schedules].sort((a, b) => a.day - b.day));
}
