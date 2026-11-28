import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type {
  Appointment,
  AvailabilityDay,
  BlockedTime,
  WeeklySchedule,
} from "@/domain/types";
import { isWeekDay } from "@/domain/weekday";
import { policy } from "@/config/policy";
import { weekDayIndex } from "@/utils/jalali";
import {
  addMinutesToTime,
  isValidTime,
  rangesOverlap,
  tehranDateTime,
} from "@/utils/time";
import { buildTimeGrid, fitsConsecutiveSlots } from "@/utils/time-grid";
import {
  isActiveAppointment,
  isValidAppointmentInterval,
  isValidIsoDate,
  isValidNow,
  validateWorkInterval,
} from "./shared";

export interface AvailabilityInput {
  barberId: string;
  date: string;
  durationMinutes: number;
  schedules: readonly WeeklySchedule[];
  appointments: readonly Appointment[];
  blockedTimes: readonly BlockedTime[];
  now: Date;
  excludeAppointmentId?: string;
}

export function getAvailability(
  input: AvailabilityInput,
): Result<AvailabilityDay, DomainErrorCode> {
  if (
    !input.barberId ||
    !isValidIsoDate(input.date) ||
    !isValidNow(input.now) ||
    !Number.isInteger(input.durationMinutes) ||
    input.durationMinutes <= 0 ||
    input.durationMinutes % policy.SLOT_MINUTES !== 0
  ) {
    return err("INVALID_INPUT");
  }

  if (
    input.schedules.some(
      (schedule) =>
        schedule.barberId !== input.barberId || !isWeekDay(schedule.day),
    )
  ) {
    return err("SCHEDULE_INVALID");
  }

  const day = weekDayIndex(input.date);
  const activeSchedules = input.schedules.filter(
    (schedule) => schedule.active && schedule.day === day,
  );
  if (activeSchedules.length > 1) return err("SCHEDULE_INVALID");
  if (activeSchedules.length === 0)
    return ok({ date: input.date, closed: true, slots: [] });

  const schedule = activeSchedules[0];
  const intervalResult = validateWorkInterval(
    schedule.startTime,
    schedule.endTime,
    "SCHEDULE_INVALID",
  );
  if (!intervalResult.ok) return intervalResult;

  const appointments = input.appointments.filter(
    (appointment) =>
      appointment.barberId === input.barberId &&
      appointment.date === input.date &&
      appointment.id !== input.excludeAppointmentId &&
      isActiveAppointment(appointment),
  );
  const blockedTimes = input.blockedTimes.filter(
    (block) => block.barberId === input.barberId && block.date === input.date,
  );

  for (const appointment of appointments) {
    if (!isValidAppointmentInterval(appointment)) return err("INVALID_INPUT");
  }
  for (const block of blockedTimes) {
    if (
      !isValidTime(block.startTime) ||
      !isValidTime(block.endTime) ||
      block.startTime >= block.endTime
    ) {
      return err("BLOCKED_TIME_INVALID");
    }
  }

  const grid = buildTimeGrid(schedule.startTime, schedule.endTime);
  const nowAt = input.now.getTime();
  const isSlotFree = (slot: string): boolean => {
    const slotStartAt = tehranDateTime(input.date, slot).getTime();
    if (slotStartAt <= nowAt) return false;

    const slotEndTime = addMinutesToTime(slot, policy.SLOT_MINUTES);
    const appointmentConflict = appointments.some((appointment) =>
      rangesOverlap(slot, slotEndTime, appointment.time, appointment.endTime),
    );
    if (appointmentConflict) return false;

    return !blockedTimes.some((block) =>
      rangesOverlap(slot, slotEndTime, block.startTime, block.endTime),
    );
  };

  const slots = grid
    .filter((startTime) =>
      fitsConsecutiveSlots(grid, startTime, input.durationMinutes, isSlotFree),
    )
    .map((startTime) => ({
      startTime,
      endTime: addMinutesToTime(startTime, input.durationMinutes),
    }));

  return ok({ date: input.date, closed: false, slots });
}

export const calculateAvailability = getAvailability;
