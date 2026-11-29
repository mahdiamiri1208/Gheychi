import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Role } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createSeedDatabase } from "@/mocks/seed";
import { createSeedRepository } from "@/repositories/public-seed";
import { services } from "@/services/client";
import { useDemoDatabaseStore } from "@/store/database";
import { tehranIso } from "@/test/time";
import { todayHoursLabel } from "@/utils/schedule";
import { BarberDiscovery } from "./BarberDiscovery";
import { PersistedPublicBarberProfile } from "./PersistedPublicBarberProfile";
import type { PublicBarberCardData } from "./types";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

function initialCatalog(): PublicBarberCardData[] {
  const repository = createSeedRepository();
  const now = new Date(tehranIso("2026-11-28", "10:00:00"));
  return repository.listBarbers().map((barber) => {
    const schedule = repository.listSchedules(barber.id);
    return {
      barber,
      schedule,
      services: repository.listServices(barber.id),
      initialHoursLabel: todayHoursLabel(schedule, now),
    };
  });
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  useDemoDatabaseStore.getState().replaceDatabase(createSeedDatabase());
});

afterEach(cleanup);

describe("public discovery client overlay", () => {
  it("adds a newly approved persisted barber without exposing the private phone", async () => {
    const reviewed = services.applications.review(
      {
        applicationId: DEMO_IDS.applications.pending,
        decision: "APPROVED",
        barberId: "barber-discovery-new",
      },
      {
        userId: DEMO_IDS.users.admin,
        activeSessionRoles: [Role.ADMIN],
        authenticated: true,
      },
    );
    expect(reviewed.ok).toBe(true);

    render(<BarberDiscovery barbers={initialCatalog()} initialQuery="" />);

    expect(await screen.findByText("نیلوفر کریمی")).toBeInTheDocument();
    expect(screen.queryByText("09121000004")).not.toBeInTheDocument();
    expect(screen.queryByText("۰۹۱۲۱۰۰۰۰۰۴")).not.toBeInTheDocument();
  });

  it("opens a persisted-only public profile without private account data", async () => {
    const reviewed = services.applications.review(
      {
        applicationId: DEMO_IDS.applications.pending,
        decision: "APPROVED",
        barberId: "barber-profile-new",
      },
      {
        userId: DEMO_IDS.users.admin,
        activeSessionRoles: [Role.ADMIN],
        authenticated: true,
      },
    );
    expect(reviewed.ok).toBe(true);

    render(<PersistedPublicBarberProfile barberId="barber-profile-new" />);

    expect(
      await screen.findByRole("heading", { name: "نیلوفر کریمی" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("۰۹۱۲۱۰۰۰۰۰۴")).not.toBeInTheDocument();
  });
});
