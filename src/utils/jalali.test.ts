import { describe, expect, it } from "vitest";
import {
  addDays,
  formatJalaliDate,
  getJalaliMonthDays,
  startOfSaturdayWeek,
  toGregorian,
  toJalali,
  weekDayIndex,
} from "./jalali";
import { WeekDay } from "@/domain/weekday";

describe("Jalali calendar boundaries", () => {
  it("handles the 1403 leap-year month and Nowruz boundary", () => {
    expect(getJalaliMonthDays(1403, 12)).toBe(30);
    expect(toJalali("2025-03-20")).toEqual({ jy: 1403, jm: 12, jd: 30 });
    expect(toJalali("2025-03-21")).toEqual({ jy: 1404, jm: 1, jd: 1 });
    expect(addDays("2025-03-20", 1)).toBe("2025-03-21");
  });

  it("round-trips month boundaries and Gregorian year changes", () => {
    expect(toJalali("2026-09-22")).toEqual({ jy: 1405, jm: 6, jd: 31 });
    expect(toJalali("2026-09-23")).toEqual({ jy: 1405, jm: 7, jd: 1 });
    expect(toGregorian(1405, 1, 1)).toEqual({
      year: 2026,
      month: 3,
      day: 21,
    });
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("keeps weeks Saturday-first across month and year boundaries", () => {
    expect(weekDayIndex("2025-03-22")).toBe(WeekDay.SATURDAY);
    expect(startOfSaturdayWeek("2025-03-24")).toBe("2025-03-22");
    expect(startOfSaturdayWeek("2027-01-01")).toBe("2026-12-26");
  });

  it("formats Persian digits and the canonical weekday", () => {
    expect(formatJalaliDate("2025-03-20", false)).toBe("۳۰ اسفند ۱۴۰۳");
    expect(formatJalaliDate("2025-03-22")).toBe("شنبه، ۲ فروردین ۱۴۰۴");
  });
});
