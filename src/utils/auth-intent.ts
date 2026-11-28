export interface BookingIntent {
  barberId: string;
  serviceId?: string;
  date?: string;
  time?: string;
}

const intentKey = "gheychi-booking-intent";
const returnKey = "gheychi-auth-return";
const authPhoneKey = "gheychi-auth-phone";
const lastBookingKey = "gheychi-last-booking";

export const LAST_BOOKING_STORAGE_KEY = lastBookingKey;

export function saveBookingIntent(intent: BookingIntent): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(intentKey, JSON.stringify(intent));
}

export function readBookingIntent(): BookingIntent | null {
  if (typeof window === "undefined") return null;
  const raw = window.sessionStorage.getItem(intentKey);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as BookingIntent;
  } catch {
    return null;
  }
}

export function clearBookingIntent(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(intentKey);
}

export function saveReturnTo(path: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(returnKey, path);
}

export function readReturnTo(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(returnKey);
}

export function clearReturnTo(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(returnKey);
}

export function safeReturnTo(path: string | null): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return "/";
  return path;
}

export function clearAuthSessionStorage(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(intentKey);
    window.sessionStorage.removeItem(returnKey);
    window.sessionStorage.removeItem(authPhoneKey);
    window.sessionStorage.removeItem(lastBookingKey);
  } catch {
    // Session storage can be unavailable in hardened browser contexts.
  }
}
