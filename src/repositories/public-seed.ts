import type { Barber, Service, WeeklySchedule } from "../domain/types";
import { createSeedDatabase } from "../mocks/seed";
import type { PublicBarber, PublicSeedRepository } from "./interfaces";
import { getWeeklySchedules } from "./schedule-access";

function toPublicBarber(barber: Barber): PublicBarber {
  const { phone: _phone, ...publicBarber } = barber;
  return structuredClone(publicBarber);
}

class SeedRepository implements PublicSeedRepository {
  private readonly barbers: readonly PublicBarber[];
  private readonly services: readonly Service[];
  private readonly schedules: ReadonlyMap<string, readonly WeeklySchedule[]>;

  constructor() {
    const database = createSeedDatabase();
    this.barbers = database.barbers.map(toPublicBarber);
    this.services = structuredClone(database.services);
    this.schedules = new Map<string, readonly WeeklySchedule[]>(
      database.barbers.map((barber) => [
        barber.id,
        structuredClone(getWeeklySchedules(database, barber.id) ?? []),
      ]),
    );
  }

  listBarbers(): readonly PublicBarber[] {
    return structuredClone(this.barbers);
  }

  getBarberById(barberId: string): PublicBarber | null {
    const barber =
      this.barbers.find((candidate) => candidate.id === barberId) ?? null;
    return structuredClone(barber);
  }

  listServices(barberId?: string): readonly Service[] {
    const services = barberId
      ? this.services.filter((service) => service.barberId === barberId)
      : this.services;
    return structuredClone(services);
  }

  getServiceById(serviceId: string): Service | null {
    const service =
      this.services.find((candidate) => candidate.id === serviceId) ?? null;
    return structuredClone(service);
  }

  listSchedules(barberId: string): readonly WeeklySchedule[] {
    return structuredClone(this.schedules.get(barberId) ?? []);
  }
}

/** Read-only public data for server components; contains no private account data. */
export function createSeedRepository(): PublicSeedRepository {
  return new SeedRepository();
}
