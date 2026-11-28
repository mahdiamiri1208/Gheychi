import { appConfig } from "@/config/app";
import { messages } from "@/messages/fa";

const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

export function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(persianDigits.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(arabicDigits.indexOf(digit)));
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => persianDigits[Number(digit)]);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 0 }).format(
    value,
  );
}

export function formatPrice(value: number): string {
  return `${formatNumber(value)} ${appConfig.currency}`;
}

export function formatDuration(minutes: number): string {
  if (minutes < 60)
    return `${formatNumber(minutes)} ${messages.formatting.minute}`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0
    ? `${formatNumber(hours)} ${messages.formatting.hour}`
    : `${formatNumber(hours)} ${messages.formatting.hour}${messages.formatting.and}${formatNumber(remainder)} ${messages.formatting.minute}`;
}
