import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { Service } from "@/domain/types";

export function validateService(
  service: Service,
  authenticatedBarberId?: string,
): Result<Service, DomainErrorCode> {
  if (!service.id || !service.barberId || !service.name.trim())
    return err("SERVICE_INVALID");
  if (
    authenticatedBarberId !== undefined &&
    authenticatedBarberId !== service.barberId
  ) {
    return err("SERVICE_BARBER_MISMATCH");
  }
  if (
    !Number.isInteger(service.durationMinutes) ||
    service.durationMinutes <= 0 ||
    service.durationMinutes % policy.SLOT_MINUTES !== 0 ||
    !Number.isInteger(service.price) ||
    service.price < 0
  ) {
    return err("SERVICE_INVALID");
  }
  return ok(service);
}
