import { isActiveAppointment, validateService } from "@/domain/policies";
import { err, type Result } from "@/domain/result";
import type { Service } from "@/domain/types";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export type ServicePatch = Partial<
  Pick<Service, "name" | "durationMinutes" | "price">
>;

export interface CreateServiceInput {
  service: Service;
  barberId: string;
}

export interface UpdateServiceInput {
  serviceId: string;
  barberId: string;
  patch: ServicePatch;
}

export class ServiceCatalogService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<Service[]> {
    return this.repositories.services.list();
  }

  getById(serviceId: string): Result<Service | null> {
    return this.repositories.services.getById(serviceId);
  }

  listByBarberId(barberId: string): Result<Service[]> {
    return this.repositories.services.listByBarberId(barberId);
  }

  create(input: CreateServiceInput): Result<Service> {
    const barber = this.repositories.barbers.getById(input.barberId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const validated = validateService(input.service, input.barberId);
    if (!validated.ok) return validated;
    return this.repositories.services.create(validated.value);
  }

  update(input: UpdateServiceInput): Result<Service> {
    const service = this.repositories.services.getById(input.serviceId);
    if (!service.ok) return service;
    if (!service.value) return err("NOT_FOUND");

    const validated = validateService(
      { ...service.value, ...input.patch },
      input.barberId,
    );
    if (!validated.ok) return validated;
    return this.repositories.services.update(input.serviceId, input.patch);
  }

  delete(serviceId: string, barberId: string): Result<boolean> {
    const service = this.repositories.services.getById(serviceId);
    if (!service.ok) return service;
    if (!service.value) return err("NOT_FOUND");
    if (service.value.barberId !== barberId)
      return err("SERVICE_BARBER_MISMATCH");

    const appointments =
      this.repositories.appointments.listByBarberId(barberId);
    if (!appointments.ok) return appointments;
    if (
      appointments.value.some(
        (appointment) =>
          appointment.serviceId === serviceId &&
          isActiveAppointment(appointment),
      )
    ) {
      return err("SCHEDULE_CONFLICT");
    }

    const deleted = this.repositories.services.delete(serviceId);
    if (!deleted.ok) return deleted;
    return deleted.value ? deleted : err("NOT_FOUND");
  }
}
