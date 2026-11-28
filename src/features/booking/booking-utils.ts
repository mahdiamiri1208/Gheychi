import { appConfig } from "@/config/app";
import type { BookingIntent } from "@/utils/auth-intent";
import {
  clearBookingIntent,
  LAST_BOOKING_STORAGE_KEY,
  readBookingIntent,
} from "@/utils/auth-intent";
import { addDays } from "@/utils/jalali";

export const BOOKING_WINDOW_DAYS = appConfig.bookingWindowDays;
let fallbackSequence = 0;

export function createAppointmentId(): string {
  try {
    if (typeof globalThis.crypto?.randomUUID === "function") {
      return `apt-${globalThis.crypto.randomUUID()}`;
    }
  } catch {
    // Fall through when Web Crypto exists but cannot generate a UUID.
  }

  fallbackSequence += 1;
  return `apt-${Date.now().toString(36)}-${fallbackSequence.toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)
    .padEnd(8, "0")}`;
}

export function buildBookingDates(today: string): string[] {
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, index) =>
    addDays(today, index),
  );
}

export function readIntentSafely(): BookingIntent | null {
  try {
    return readBookingIntent();
  } catch {
    return null;
  }
}

export function clearIntentSafely(): void {
  try {
    clearBookingIntent();
  } catch {
    // Session storage can be unavailable in hardened browser contexts.
  }
}

export function readLastBookingId(): string | null {
  try {
    const value = window.sessionStorage.getItem(LAST_BOOKING_STORAGE_KEY);
    return value?.trim() ? value : null;
  } catch {
    return null;
  }
}

export function storeLastBookingId(appointmentId: string): void {
  try {
    window.sessionStorage.setItem(LAST_BOOKING_STORAGE_KEY, appointmentId);
  } catch {
    // The in-memory success state still works when storage is unavailable.
  }
}

export function clearLastBookingId(): void {
  try {
    window.sessionStorage.removeItem(LAST_BOOKING_STORAGE_KEY);
  } catch {
    // Ignore unavailable session storage.
  }
}

export function isReloadNavigation(): boolean {
  if (
    typeof performance === "undefined" ||
    typeof PerformanceNavigationTiming === "undefined"
  ) {
    return false;
  }
  const entry = performance.getEntriesByType("navigation")[0];
  return (
    entry instanceof PerformanceNavigationTiming && entry.type === "reload"
  );
}
