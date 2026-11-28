import jalaali from "jalaali-js";
import { WeekDay } from "@/domain/weekday";
import { messages } from "@/messages/fa";
import { toPersianDigits } from "./persian";

const jalaliMonths = messages.calendar.months;
const weekDays = messages.calendar.weekDays;
const jsDayToWeekDay: readonly WeekDay[] = [
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
  WeekDay.FRIDAY,
  WeekDay.SATURDAY,
];

export function parseIsoDate(isoDate: string): {
  year: number;
  month: number;
  day: number;
} {
  const [year, month, day] = isoDate.split("-").map(Number);
  return { year, month, day };
}

export function toJalali(isoDate: string): {
  jy: number;
  jm: number;
  jd: number;
} {
  const { year, month, day } = parseIsoDate(isoDate);
  return jalaali.toJalaali(year, month, day);
}

export function toGregorian(
  year: number,
  month: number,
  day: number,
): { year: number; month: number; day: number } {
  const gregorian = jalaali.toGregorian(year, month, day);
  return { year: gregorian.gy, month: gregorian.gm, day: gregorian.gd };
}

export function formatJalaliDate(isoDate: string, withWeekDay = true): string {
  const { jy, jm, jd } = toJalali(isoDate);
  const date = `${toPersianDigits(jd)} ${jalaliMonths[jm - 1]} ${toPersianDigits(jy)}`;
  return withWeekDay ? `${weekDays[weekDayIndex(isoDate)]}، ${date}` : date;
}

export function jalaliMonthLabel(year: number, month: number): string {
  return `${jalaliMonths[month - 1]} ${toPersianDigits(year)}`;
}

export function getJalaliMonthDays(year: number, month: number): number {
  return jalaali.jalaaliMonthLength(year, month);
}

export function weekDayIndex(isoDate: string): WeekDay {
  const { year, month, day } = parseIsoDate(isoDate);
  const jsDay = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return jsDayToWeekDay[jsDay];
}

export function weekDayLabel(index: WeekDay): string {
  return weekDays[index];
}

export function addDays(isoDate: string, amount: number): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const date = new Date(Date.UTC(year, month - 1, day + amount));
  return date.toISOString().slice(0, 10);
}

export function startOfSaturdayWeek(isoDate: string): string {
  return addDays(isoDate, -weekDayIndex(isoDate));
}
