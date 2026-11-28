import { toLatinDigits, toPersianDigits } from "./persian";

export function normalizePhone(value: string): string | null {
  let normalized = toLatinDigits(value).replace(/[\s()-]/g, "");
  if (normalized.startsWith("0098")) normalized = `0${normalized.slice(4)}`;
  else if (normalized.startsWith("+98")) normalized = `0${normalized.slice(3)}`;
  else if (normalized.startsWith("98") && normalized.length === 12)
    normalized = `0${normalized.slice(2)}`;
  return /^09\d{9}$/.test(normalized) ? normalized : null;
}

export function isValidIranianMobile(value: string): boolean {
  return normalizePhone(value) !== null;
}

export function formatPhone(value: string): string {
  const normalized = normalizePhone(value);
  if (!normalized) return toPersianDigits(value);
  return toPersianDigits(
    `${normalized.slice(0, 4)} ${normalized.slice(4, 7)} ${normalized.slice(7)}`,
  );
}

export function maskPhone(value: string): string {
  const normalized = normalizePhone(value);
  if (!normalized) return toPersianDigits(value);
  return toPersianDigits(`${normalized.slice(0, 4)}***${normalized.slice(-4)}`);
}
