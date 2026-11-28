import { getAvailability } from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type { AvailabilityDay } from "@/domain/types";
import { weekDayIndex } from "@/utils/jalali";
import { addMinutesToTime, isValidTime, timeToMinutes } from "@/utils/time";
import { isAlignedTime } from "@/domain/policies/shared";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface AvailabilityQuery {
  barberId: string;
  date: string;
  durationMinutes: number;
  excludeAppointmentId?: string;
}

export interface AvailabilitySlotQuery extends AvailabilityQuery {
  time: string;
}

export class AvailabilityService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  getDay(input: AvailabilityQuery): Result<AvailabilityDay> {
    const barber = this.repositories.barbers.getById(input.barberId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const schedules = this.repositories.schedules.listByBarberId(
      input.barberId,
    );
    if (!schedules.ok) return schedules;
    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;
    const blockedTimes = this.repositories.blockedTimes.listByBarberId(
      input.barberId,
    );
    if (!blockedTimes.ok) return blockedTimes;

    return getAvailability({
      ...input,
      schedules: schedules.value,
      appointments: appointments.value,
      blockedTimes: blockedTimes.value,
      now: this.now(),
    });
  }

  assertSlotAvailable(input: AvailabilitySlotQuery): Result<void> {
    if (!isValidTime(input.time) || !isAlignedTime(input.time))
      return err("INVALID_INPUT");

    const day = this.getDay(input);
    if (!day.ok) return day;

    const schedules = this.repositories.schedules.listByBarberId(
      input.barberId,
    );
    if (!schedules.ok) return schedules;
    const schedule = schedules.value.find(
      (entry) => entry.active && entry.day === weekDayIndex(input.date),
    );
    if (!schedule) return err("CLOSED_DAY");

    const endMinutes = timeToMinutes(input.time) + input.durationMinutes;
    const endTime = addMinutesToTime(input.time, input.durationMinutes);
    if (
      endMinutes > 1440 ||
      input.time < schedule.startTime ||
      endTime > schedule.endTime
    ) {
      return err("OUTSIDE_WORKING_HOURS");
    }

    const available = day.value.slots.some(
      (slot) => slot.startTime === input.time && slot.endTime === endTime,
    );
    return available ? ok(undefined) : err("SLOT_UNAVAILABLE");
  }
}
