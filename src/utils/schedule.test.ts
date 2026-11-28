import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { addDays } from "./jalali";
import { normalizeSearch, todayHoursLabel } from "./schedule";

const schedules = createSeedDatabase().schedules.filter(
  (entry) => entry.barberId === DEMO_IDS.barbers.arman,
);

describe("todayHoursLabel", () => {
  it("uses the active weekly schedule instead of barber default hours", () => {
    expect(
      todayHoursLabel(schedules, new Date("2026-11-28T10:00:00+03:30")),
    ).toBe("امروز ۰۹:۰۰ تا ۱۸:۰۰");
    expect(
      todayHoursLabel(schedules, new Date("2026-11-29T10:00:00+03:30")),
    ).toBe("امروز ۰۹:۳۰ تا ۱۸:۳۰");
  });

  it("reports the scheduled closed day", () => {
    const friday = addDays("2026-11-28", 6);
    expect(
      todayHoursLabel(schedules, new Date(`${friday}T10:00:00+03:30`)),
    ).toBe(messages.public.todayClosed);
  });

  it("does not fall back to default hours for a missing schedule", () => {
    expect(todayHoursLabel([], new Date("2026-11-28T10:00:00+03:30"))).toBe(
      messages.public.todayClosed,
    );
  });
});

describe("normalizeSearch", () => {
  it("normalizes Persian Arabic letter variants and whitespace", () => {
    expect(normalizeSearch("  آرمـان  ")).toBe("آرمـان");
    expect(normalizeSearch("كريم")).toBe(normalizeSearch("کریم"));
  });
});
