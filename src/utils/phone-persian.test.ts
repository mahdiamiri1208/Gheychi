import { describe, expect, it } from "vitest";
import { formatPhone, isValidIranianMobile, normalizePhone } from "./phone";
import {
  formatDuration,
  formatNumber,
  formatPrice,
  toPersianDigits,
} from "./persian";

describe("phone utilities", () => {
  it("normalizes international and formatted Iranian mobile numbers", () => {
    expect(normalizePhone("+98 912 345 6789")).toBe("09123456789");
    expect(normalizePhone("0098 (912) 345-6789")).toBe("09123456789");
    expect(normalizePhone("0912 345 6789")).toBe("09123456789");
    expect(isValidIranianMobile("09123456789")).toBe(true);
  });

  it("rejects malformed phone numbers", () => {
    expect(normalizePhone("123456")).toBeNull();
    expect(normalizePhone("0912345678")).toBeNull();
    expect(isValidIranianMobile("+98 912 345 678")).toBe(false);
  });
});

describe("Persian UI formatting utilities", () => {
  it("formats digits, numbers, prices, and durations for display", () => {
    expect(toPersianDigits("123456")).toBe("۱۲۳۴۵۶");
    expect(formatNumber(120_000)).toContain("۱۲۰٬۰۰۰");
    expect(formatPrice(120_000)).toContain("تومان");
    expect(formatDuration(90)).toContain("ساعت");
  });

  it("formats and masks phones with Persian digits", () => {
    expect(formatPhone("09123456789")).toBe("۰۹۱۲ ۳۴۵ ۶۷۸۹");
    expect(formatPhone("09123456789")).not.toContain("1");
  });
});
