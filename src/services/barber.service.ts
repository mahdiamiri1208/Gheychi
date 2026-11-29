import { err, ok, type Result } from "@/domain/result";
import type {
  Barber,
  DemoDatabase,
  Service,
  WeeklySchedule,
} from "@/domain/types";
import { validateWorkInterval } from "@/domain/policies/shared";
import type { PublicBarber } from "../repositories/interfaces";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export type BarberDefaultsPatch = Partial<
  Pick<Barber, "workStartTime" | "workEndTime" | "slug">
>;

export interface PublicBarberCatalogEntry {
  barber: PublicBarber;
  services: Service[];
  schedule: WeeklySchedule[];
}

export function buildPublicBarberCatalog(
  database: DemoDatabase,
): PublicBarberCatalogEntry[] {
  return database.barbers.map((barber) => ({
    barber: toPublicBarber(barber),
    services: database.services.filter(
      (service) => service.barberId === barber.id,
    ),
    schedule: database.schedules
      .filter((schedule) => schedule.barberId === barber.id)
      .sort((first, second) => first.day - second.day),
  }));
}

function toPublicBarber(barber: Barber): PublicBarber {
  return {
    id: barber.id,
    userId: barber.userId,
    name: barber.name,
    workStartTime: barber.workStartTime,
    workEndTime: barber.workEndTime,
    slug: barber.slug,
  };
}

export class BarberService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<Barber[]> {
    return this.repositories.barbers.list();
  }

  listPublic(): Result<PublicBarber[]> {
    const barbers = this.repositories.barbers.list();
    return barbers.ok ? ok(barbers.value.map(toPublicBarber)) : barbers;
  }

  getById(barberId: string): Result<Barber | null> {
    return this.repositories.barbers.getById(barberId);
  }

  getPublicById(barberId: string): Result<PublicBarber | null> {
    const barber = this.repositories.barbers.getById(barberId);
    return barber.ok && barber.value
      ? ok(toPublicBarber(barber.value))
      : barber.ok
        ? ok(null)
        : barber;
  }

  getByUserId(userId: string): Result<Barber | null> {
    return this.repositories.barbers.getByUserId(userId);
  }

  updateDefaults(barberId: string, patch: BarberDefaultsPatch): Result<Barber> {
    const barberResult = this.repositories.barbers.getById(barberId);
    if (!barberResult.ok) return barberResult;
    if (!barberResult.value) return err("NOT_FOUND");

    const nextPatch: BarberDefaultsPatch = { ...patch };
    if (patch.slug !== undefined) {
      const slug = patch.slug.trim();
      if (!slug) return err("INVALID_INPUT");
      nextPatch.slug = slug;
    }

    const candidate = { ...barberResult.value, ...nextPatch };
    const interval = validateWorkInterval(
      candidate.workStartTime,
      candidate.workEndTime,
      "SCHEDULE_INVALID",
    );
    if (!interval.ok) return interval;

    return this.repositories.barbers.updateDefaults(barberId, nextPatch);
  }
}
