import { APP_UTC_OFFSET } from "@/config/app";

export function tehranIso(date: string, time: string): string {
  return `${date}T${time}${APP_UTC_OFFSET}`;
}
