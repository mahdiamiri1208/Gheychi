import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  resolve(process.cwd(), "src/styles/tokens.css"),
  "utf8",
);
const tokens = Object.fromEntries(
  [...css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6});/gi)].map((match) => [
    match[1],
    match[2],
  ]),
);

function luminance(hex: string): number {
  const channels = hex
    .slice(1)
    .match(/.{2}/g)!
    .map((channel) => Number.parseInt(channel, 16) / 255)
    .map((channel) =>
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
    );
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string, background: string): number {
  const first = luminance(tokens[foreground]);
  const second = luminance(tokens[background]);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe("theme contrast", () => {
  it.each([
    ["text-strong", "surface"],
    ["text-body", "surface"],
    ["text-muted", "surface"],
    ["text-muted", "indigo-50"],
    ["indigo-700", "surface"],
    ["indigo-600", "surface"],
    ["surface", "indigo-900"],
    ["indigo-100", "indigo-950"],
    ["booked", "booked-soft"],
    ["arrived", "arrived-soft"],
    ["completed", "completed-soft"],
    ["cancelled", "cancelled-soft"],
    ["danger", "danger-soft"],
    ["warning", "warning-soft"],
    ["peach-700", "surface"],
  ])("%s on %s meets WCAG AA", (foreground, background) => {
    expect(contrast(foreground, background)).toBeGreaterThanOrEqual(4.5);
  });
});
