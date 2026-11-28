/** Canonical frontend weekday indexes, ordered Saturday-first. */
export const WeekDay = {
  SATURDAY: 0,
  SUNDAY: 1,
  MONDAY: 2,
  TUESDAY: 3,
  WEDNESDAY: 4,
  THURSDAY: 5,
  FRIDAY: 6,
} as const;

export type WeekDay = (typeof WeekDay)[keyof typeof WeekDay];

export const WEEK_DAYS = [
  WeekDay.SATURDAY,
  WeekDay.SUNDAY,
  WeekDay.MONDAY,
  WeekDay.TUESDAY,
  WeekDay.WEDNESDAY,
  WeekDay.THURSDAY,
  WeekDay.FRIDAY,
] as const satisfies readonly WeekDay[];

export const WEEK_DAY_COUNT = WEEK_DAYS.length;

export function isWeekDay(value: number): value is WeekDay {
  return (
    Number.isInteger(value) &&
    value >= WeekDay.SATURDAY &&
    value <= WeekDay.FRIDAY
  );
}
