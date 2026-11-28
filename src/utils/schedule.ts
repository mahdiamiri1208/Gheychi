import { messages } from "@/messages/fa";
import { toPersianDigits } from "./persian";
import { weekDayIndex } from "./jalali";
import { isoInTehran } from "./time";
import type { WeeklySchedule } from "@/domain/types";

export function todayHoursLabel(
  schedules: readonly WeeklySchedule[],
  now: Date,
): string {
  const today = isoInTehran(now).slice(0, 10);
  const schedule = schedules.find(
    (entry) => entry.active && entry.day === weekDayIndex(today),
  );

  if (!schedule) return messages.public.todayClosed;
  return `${messages.public.todayOpen} ${toPersianDigits(schedule.startTime)} ${messages.public.hoursTo} ${toPersianDigits(schedule.endTime)}`;
}

export function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("fa-IR")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}
