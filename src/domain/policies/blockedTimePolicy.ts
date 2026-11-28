import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { Appointment, BlockedTime } from "@/domain/types";
import { rangesOverlap } from "@/utils/time";
import {
  isActiveAppointment,
  isAlignedTime,
  isValidAppointmentInterval,
  isValidIsoDate,
} from "./shared";

export function validateBlockedTime(
  block: BlockedTime,
  appointments: readonly Appointment[],
  otherBlocks: readonly BlockedTime[],
): Result<BlockedTime, DomainErrorCode> {
  if (
    !block.id ||
    !block.barberId ||
    !isValidIsoDate(block.date) ||
    !isAlignedTime(block.startTime) ||
    !isAlignedTime(block.endTime) ||
    block.startTime >= block.endTime
  ) {
    return err("BLOCKED_TIME_INVALID");
  }

  const appointmentConflict = appointments.some(
    (appointment) =>
      isActiveAppointment(appointment) &&
      appointment.barberId === block.barberId &&
      appointment.date === block.date &&
      isValidAppointmentInterval(appointment) &&
      rangesOverlap(
        block.startTime,
        block.endTime,
        appointment.time,
        appointment.endTime,
      ),
  );
  if (appointmentConflict) return err("BLOCKED_TIME_CONFLICT");

  const blockConflict = otherBlocks.some(
    (other) =>
      other.id !== block.id &&
      other.barberId === block.barberId &&
      other.date === block.date &&
      rangesOverlap(
        block.startTime,
        block.endTime,
        other.startTime,
        other.endTime,
      ),
  );
  if (blockConflict) return err("BLOCKED_TIME_CONFLICT");

  return ok(block);
}
