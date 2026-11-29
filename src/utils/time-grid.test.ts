import { policy } from "@/config/policy";
import { WeekDay } from "@/domain/weekday";
import { describe, expect, it } from "vitest";
import {
  addMinutesToTime,
  isValidTime,
  minutesToTime,
  rangesOverlap,
  timeToMinutes,
} from "./time";
import {
  buildTimeGrid,
  fitsConsecutiveSlots,
  intervalOverlaps,
  TIME_OPTIONS,
} from "./time-grid";
import {
  addDays,
  startOfSaturdayWeek,
  weekDayIndex,
  weekDayLabel,
} from "./jalali";

describe("time utilities", () => {
  it("converts between HH:mm and minute offsets", () => {
    expect(timeToMinutes("09:30")).toBe(570);
    expect(minutesToTime(570)).toBe("09:30");
    expect(addMinutesToTime("23:45", 30)).toBe("00:15");
    expect(isValidTime("24:00")).toBe(false);
    expect(isValidTime("09:60")).toBe(false);
    expect(isValidTime("09:30")).toBe(true);
  });

  it("treats adjacent intervals as non-overlapping", () => {
    expect(rangesOverlap("09:00", "09:30", "09:30", "10:00")).toBe(false);
    expect(rangesOverlap("09:00", "10:00", "09:30", "10:30")).toBe(true);
    expect(intervalOverlaps("09:00", "09:30", "09:30", "10:00")).toBe(false);
  });
});

describe("time-grid utilities", () => {
  it("provides a complete Persian-labelled day on the configured grid", () => {
    expect(TIME_OPTIONS).toHaveLength((24 * 60) / policy.SLOT_MINUTES);
    expect(TIME_OPTIONS[0]).toEqual({ value: "00:00", label: "۰۰:۰۰" });
    expect(TIME_OPTIONS.at(-1)).toEqual({ value: "23:30", label: "۲۳:۳۰" });
  });

  it("builds only complete 30-minute grid entries", () => {
    expect(buildTimeGrid("09:00", "10:30")).toEqual([
      "09:00",
      "09:30",
      "10:00",
    ]);
    expect(buildTimeGrid("09:00", "10:00")).toEqual(["09:00", "09:30"]);
  });

  it("requires every consecutive slot for longer services", () => {
    const grid = buildTimeGrid("09:00", "12:00");
    expect(fitsConsecutiveSlots(grid, "09:00", 90, () => true)).toBe(true);
    expect(
      fitsConsecutiveSlots(grid, "09:00", 90, (slot) => slot !== "10:00"),
    ).toBe(false);
    expect(fitsConsecutiveSlots(grid, "11:00", 90, () => true)).toBe(false);
    expect(fitsConsecutiveSlots(grid, "09:15", 30, () => true)).toBe(false);
  });
});

describe("Jalali date utilities used by scheduling", () => {
  it("uses the canonical Saturday-first weekday indexes and labels", () => {
    expect(weekDayIndex("2026-11-28")).toBe(WeekDay.SATURDAY);
    expect(weekDayIndex("2026-11-29")).toBe(WeekDay.SUNDAY);
    expect(weekDayIndex("2026-12-04")).toBe(WeekDay.FRIDAY);
    expect(weekDayLabel(WeekDay.SATURDAY)).toBe("شنبه");
    expect(weekDayLabel(WeekDay.FRIDAY)).toBe("جمعه");
    expect(startOfSaturdayWeek("2026-11-30")).toBe("2026-11-28");
    expect(startOfSaturdayWeek("2026-12-04")).toBe("2026-11-28");
    expect(addDays("2026-11-30", 2)).toBe("2026-12-02");
  });
});
