import { z } from "zod";
import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { isValidTime, timeToMinutes } from "@/utils/time";

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, messages.validation.alignedTime)
  .refine(
    (value) =>
      isValidTime(value) && timeToMinutes(value) % policy.SLOT_MINUTES === 0,
    messages.validation.alignedTime,
  );

export const barberApplicationSchema = z
  .object({
    name: z.string().trim().min(1, messages.validation.nameRequired),
    workStartTime: timeSchema,
    workEndTime: timeSchema,
  })
  .superRefine((values, context) => {
    if (
      !isValidTime(values.workStartTime) ||
      !isValidTime(values.workEndTime)
    ) {
      return;
    }
    const duration =
      timeToMinutes(values.workEndTime) - timeToMinutes(values.workStartTime);
    if (duration <= 0) {
      context.addIssue({
        code: "custom",
        path: ["workEndTime"],
        message: messages.validation.startBeforeEnd,
      });
      return;
    }
    if (duration < policy.MIN_WORK_INTERVAL_MINUTES) {
      context.addIssue({
        code: "custom",
        path: ["workEndTime"],
        message: messages.validation.minimumDuration,
      });
    }
  });

export type BarberApplicationValues = z.infer<typeof barberApplicationSchema>;
