import { WeekDay } from "@/domain/weekday";

export const APP_TIME_ZONE = "Asia/Tehran" as const;
export const APP_UTC_OFFSET = "+03:30" as const;
export const DEMO_TODAY = "2026-11-28" as const;
export const DEMO_NOW = `2026-11-28T10:00:00.000${APP_UTC_OFFSET}` as const;
export const DEMO_STORE_VERSION = 3 as const;

export const appConfig = {
  name: "قیچی",
  locale: "fa-IR",
  direction: "rtl",
  timeZone: APP_TIME_ZONE,
  currency: "تومان",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  demoToday: DEMO_TODAY,
  demoNow: DEMO_NOW,
  bookingWindowDays: 14,
  devTools:
    process.env.NEXT_PUBLIC_DEV_TOOLS === "true" ||
    process.env.NODE_ENV === "development",
  defaultSchedule: {
    closedDay: WeekDay.FRIDAY,
  },
} as const;
