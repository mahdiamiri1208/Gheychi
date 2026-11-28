import { validateBlockedTime } from "@/domain/policies";
import { err, ok, type Result } from "@/domain/result";
import type { BlockedTime } from "@/domain/types";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export type BlockedTimePatch = Partial<Omit<BlockedTime, "id" | "barberId">>;

export interface CreateBlockedTimeInput {
  blockedTime: BlockedTime;
  barberId: string;
}

export interface UpdateBlockedTimeInput {
  blockedTimeId: string;
  barberId: string;
  patch: BlockedTimePatch;
}

export class BlockedTimeService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  list(): Result<BlockedTime[]> {
    return this.repositories.blockedTimes.list();
  }

  getById(
    blockedTimeId: string,
    barberId?: string,
  ): Result<BlockedTime | null> {
    return this.repositories.blockedTimes.getById(blockedTimeId, barberId);
  }

  listByBarberId(barberId: string): Result<BlockedTime[]> {
    return this.repositories.blockedTimes.listByBarberId(barberId);
  }

  listByBarberAndDate(barberId: string, date: string): Result<BlockedTime[]> {
    return this.repositories.blockedTimes.listByBarberAndDate(barberId, date);
  }

  create(input: CreateBlockedTimeInput): Result<BlockedTime> {
    if (input.blockedTime.barberId !== input.barberId)
      return err("ACCESS_DENIED");
    const barber = this.repositories.barbers.getById(input.barberId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;
    const blocks = this.repositories.blockedTimes.listByBarberId(
      input.barberId,
    );
    if (!blocks.ok) return blocks;

    const validated = validateBlockedTime(
      input.blockedTime,
      appointments.value,
      blocks.value,
    );
    if (!validated.ok) return validated;
    return this.repositories.blockedTimes.create(validated.value);
  }

  createMany(
    barberId: string,
    blockedTimes: readonly BlockedTime[],
  ): Result<BlockedTime[]> {
    const barber = this.repositories.barbers.getById(barberId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const appointments =
      this.repositories.appointments.listByBarberId(barberId);
    if (!appointments.ok) return appointments;
    const existing = this.repositories.blockedTimes.listByBarberId(barberId);
    if (!existing.ok) return existing;

    const validated: BlockedTime[] = [];
    for (const blockedTime of blockedTimes) {
      if (blockedTime.barberId !== barberId) return err("ACCESS_DENIED");
      const result = validateBlockedTime(blockedTime, appointments.value, [
        ...existing.value,
        ...validated,
      ]);
      if (!result.ok) return result;
      validated.push(result.value);
    }

    const created: BlockedTime[] = [];
    for (const blockedTime of validated) {
      const result = this.repositories.blockedTimes.create(blockedTime);
      if (!result.ok) return result;
      created.push(result.value);
    }
    return ok(created);
  }

  update(input: UpdateBlockedTimeInput): Result<BlockedTime> {
    const blockedTime = this.repositories.blockedTimes.getById(
      input.blockedTimeId,
      input.barberId,
    );
    if (!blockedTime.ok) return blockedTime;
    if (!blockedTime.value) return err("NOT_FOUND");

    const appointments = this.repositories.appointments.listByBarberId(
      input.barberId,
    );
    if (!appointments.ok) return appointments;
    const blocks = this.repositories.blockedTimes.listByBarberId(
      input.barberId,
    );
    if (!blocks.ok) return blocks;

    const candidate = { ...blockedTime.value, ...input.patch };
    const validated = validateBlockedTime(
      candidate,
      appointments.value,
      blocks.value,
    );
    if (!validated.ok) return validated;

    return this.repositories.blockedTimes.update(
      input.blockedTimeId,
      {
        date: validated.value.date,
        startTime: validated.value.startTime,
        endTime: validated.value.endTime,
        reason: validated.value.reason,
      },
      input.barberId,
    );
  }

  delete(blockedTimeId: string, barberId: string): Result<boolean> {
    const blockedTime = this.repositories.blockedTimes.getById(
      blockedTimeId,
      barberId,
    );
    if (!blockedTime.ok) return blockedTime;
    if (!blockedTime.value) return err("NOT_FOUND");

    const deleted = this.repositories.blockedTimes.delete(
      blockedTimeId,
      barberId,
    );
    if (!deleted.ok) return deleted;
    return deleted.value ? deleted : err("NOT_FOUND");
  }
}
