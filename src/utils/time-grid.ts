import { policy } from "@/config/policy";
import { toPersianDigits } from "./persian";
import { minutesToTime, rangesOverlap, timeToMinutes } from "./time";

export function buildTimeGrid(startTime: string, endTime: string): string[] {
  const slots: string[] = [];
  for (
    let minute = timeToMinutes(startTime);
    minute + policy.SLOT_MINUTES <= timeToMinutes(endTime);
    minute += policy.SLOT_MINUTES
  ) {
    slots.push(minutesToTime(minute));
  }
  return slots;
}

export function fitsConsecutiveSlots(
  grid: string[],
  startTime: string,
  durationMinutes: number,
  isSlotFree: (slot: string) => boolean,
): boolean {
  const startIndex = grid.indexOf(startTime);
  if (startIndex < 0 || durationMinutes % policy.SLOT_MINUTES !== 0)
    return false;
  const required = durationMinutes / policy.SLOT_MINUTES;
  return (
    grid.slice(startIndex, startIndex + required).length === required &&
    grid.slice(startIndex, startIndex + required).every(isSlotFree)
  );
}

export function intervalOverlaps(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
): boolean {
  return rangesOverlap(startA, endA, startB, endB);
}

export const TIME_OPTIONS = buildTimeGrid("00:00", "24:00").map((value) => ({
  value,
  label: toPersianDigits(value),
}));
