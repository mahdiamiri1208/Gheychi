import { WEEK_DAYS, WEEK_DAY_COUNT } from "@/domain/weekday";
import {
  findScheduleConflicts,
  validateWeeklySchedule,
  validateWeeklySchedules,
} from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type { Appointment, WeekDay, WeeklySchedule } from "@/domain/types";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface UpdateScheduleDayInput {
  barberId: string;
  day: WeekDay;
  schedule: WeeklySchedule;
}

export interface ReplaceScheduleInput {
  barberId: string;
  schedules: readonly WeeklySchedule[];
}

export class ScheduleService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  listByBarberId(barberId: string): Result<WeeklySchedule[]> {
    return this.repositories.schedules.listByBarberId(barberId);
  }

  getForDay(barberId: string, day: WeekDay): Result<WeeklySchedule | null> {
    return this.repositories.schedules.getForDay(barberId, day);
  }

  updateDay(input: UpdateScheduleDayInput): Result<WeeklySchedule> {
    if (
      input.schedule.day !== input.day ||
      input.schedule.barberId !== input.barberId
    ) {
      return err("SCHEDULE_INVALID");
    }
    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;

    const validated = validateWeeklySchedule(
      input.schedule,
      appointments.value,
    );
    if (!validated.ok) return validated;
    return this.repositories.schedules.updateDay(
      input.barberId,
      input.day,
      validated.value,
    );
  }

  replace(input: ReplaceScheduleInput): Result<WeeklySchedule[]> {
    if (
      input.schedules.length !== WEEK_DAY_COUNT ||
      input.schedules.some((schedule) => schedule.barberId !== input.barberId)
    ) {
      return err("SCHEDULE_INVALID");
    }
    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;

    const validated = validateWeeklySchedules(
      input.schedules,
      appointments.value,
    );
    if (!validated.ok) return validated;
    return this.repositories.schedules.replaceForBarber(input.barberId, [
      ...validated.value,
    ]);
  }

  findConflicts(input: ReplaceScheduleInput): Result<Appointment[]> {
    if (
      input.schedules.length !== WEEK_DAY_COUNT ||
      input.schedules.some(
        (schedule) => schedule.barberId !== input.barberId,
      ) ||
      new Set(input.schedules.map((schedule) => schedule.day)).size !==
        WEEK_DAY_COUNT ||
      !WEEK_DAYS.every((day) =>
        input.schedules.some((schedule) => schedule.day === day),
      )
    ) {
      return err("SCHEDULE_INVALID");
    }
    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;

    const conflicts = input.schedules.flatMap((schedule) =>
      findScheduleConflicts(schedule, appointments.value),
    );
    return ok([
      ...new Map(
        conflicts.map((appointment) => [appointment.id, appointment]),
      ).values(),
    ]);
  }
}
