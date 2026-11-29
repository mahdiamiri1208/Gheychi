import { messages } from "@/messages/fa";
import { formatJalaliDate } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { isoInTehran } from "@/utils/time";

export function formatApplicationTimestamp(iso: string): string {
  const tehran = isoInTehran(new Date(iso));
  return `${formatJalaliDate(tehran.slice(0, 10))}، ${toPersianDigits(
    tehran.slice(11, 16),
  )}`;
}

export function formatApplicationHours(
  startTime: string,
  endTime: string,
): string {
  return `${toPersianDigits(startTime)} ${messages.components.time.to} ${toPersianDigits(endTime)}`;
}
