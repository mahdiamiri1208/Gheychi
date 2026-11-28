import { policy } from "@/config/policy";
import type { DomainErrorCode, Result } from "@/domain/result";
import { err, ok } from "@/domain/result";
import type { OtpChallenge } from "@/domain/types";
import { normalizePhone } from "@/utils/phone";
import { isValidNow, MINUTE_MS } from "./shared";

export function createOtpChallenge(
  phone: string,
  now: Date,
): Result<OtpChallenge, DomainErrorCode> {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone || !isValidNow(now))
    return err(normalizedPhone ? "INVALID_INPUT" : "INVALID_PHONE");

  return ok({
    phone: normalizedPhone,
    code: policy.MOCK_OTP,
    expiresAt: new Date(
      now.getTime() + policy.OTP_TTL_MINUTES * MINUTE_MS,
    ).toISOString(),
    attempts: 0,
    resendAvailableAt: new Date(
      now.getTime() + policy.OTP_RESEND_COOLDOWN_SECONDS * 1000,
    ).toISOString(),
    createdAt: now.toISOString(),
  });
}

export function verifyOtp(
  challenge: OtpChallenge,
  code: string,
  now: Date,
): Result<OtpChallenge, DomainErrorCode> {
  if (!isValidNow(now)) return err("INVALID_INPUT");
  const expiresAt = new Date(challenge.expiresAt).getTime();
  if (!Number.isFinite(expiresAt) || now.getTime() >= expiresAt)
    return err("OTP_EXPIRED");
  if (challenge.attempts >= policy.OTP_MAX_ATTEMPTS)
    return err("OTP_ATTEMPTS_EXCEEDED");
  if (code !== challenge.code) return err("INVALID_OTP");
  return ok(challenge);
}

export function incrementOtpAttempts(challenge: OtpChallenge): OtpChallenge {
  return {
    ...challenge,
    attempts: Math.min(policy.OTP_MAX_ATTEMPTS, challenge.attempts + 1),
  };
}

export function canResendOtp(
  challenge: OtpChallenge,
  now: Date,
): Result<void, DomainErrorCode> {
  if (!isValidNow(now)) return err("INVALID_INPUT");
  const resendAvailableAt = new Date(challenge.resendAvailableAt).getTime();
  if (!Number.isFinite(resendAvailableAt)) return err("INVALID_INPUT");
  if (now.getTime() < resendAvailableAt) return err("OTP_RESEND_COOLDOWN");
  return ok(undefined);
}

export function resendOtpChallenge(
  challenge: OtpChallenge,
  now: Date,
): Result<OtpChallenge, DomainErrorCode> {
  const cooldownResult = canResendOtp(challenge, now);
  if (!cooldownResult.ok) return cooldownResult;
  return createOtpChallenge(challenge.phone, now);
}
