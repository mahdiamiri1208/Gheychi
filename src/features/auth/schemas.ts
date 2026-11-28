import { policy } from "@/config/policy";
import { messages } from "@/messages/fa";
import { normalizePhone } from "@/utils/phone";
import { toLatinDigits } from "@/utils/persian";
import { z } from "zod";

export const loginSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((value) => normalizePhone(value) !== null, {
      message: messages.errors.INVALID_PHONE,
    }),
});

export const verifySchema = z.object({
  otp: z
    .string()
    .refine(
      (value) =>
        toLatinDigits(value).replace(/\D/g, "").length === policy.OTP_LENGTH,
      { message: messages.errors.INVALID_OTP },
    ),
});

export const completeProfileSchema = z.object({
  name: z.string().trim().min(1, { message: messages.validation.nameRequired }),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type VerifyValues = z.infer<typeof verifySchema>;
export type CompleteProfileValues = z.infer<typeof completeProfileSchema>;
