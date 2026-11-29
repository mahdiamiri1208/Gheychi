import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { messages } from "@/messages/fa";
import { tehranIso } from "@/test/time";
import { addDays } from "./jalali";
import { normalizeSearch, todayHoursLabel } from "./schedule";

const schedules = createSeedDatabase().schedules.filter(
  (entry) => entry.barberId === DEMO_IDS.barbers.arman,
);

describe("todayHoursLabel", () => {
  it("uses the active weekly schedule instead of barber default hours", () => {
    expect(
      todayHoursLabel(schedules, new Date(tehranIso("2026-11-28", "10:00:00"))),
    ).toBe("امروز ۰۹:۰۰ تا ۱۸:۰۰");
    expect(
      todayHoursLabel(schedules, new Date(tehranIso("2026-11-29", "10:00:00"))),
    ).toBe("امروز ۰۹:۳۰ تا ۱۸:۳۰");
  });

  it("reports the scheduled closed day", () => {
    const friday = addDays("2026-11-28", 6);
    expect(
      todayHoursLabel(schedules, new Date(tehranIso(friday, "10:00:00"))),
    ).toBe(messages.public.todayClosed);
  });

  it("does not fall back to default hours for a missing schedule", () => {
    expect(
      todayHoursLabel([], new Date(tehranIso("2026-11-28", "10:00:00"))),
    ).toBe(messages.public.todayClosed);
  });
});

describe("normalizeSearch", () => {
  it("normalizes Persian Arabic letter variants and whitespace", () => {
    expect(normalizeSearch("  آرمـان  ")).toBe("آرمـان");
    expect(normalizeSearch("كريم")).toBe(normalizeSearch("کریم"));
  });
});
