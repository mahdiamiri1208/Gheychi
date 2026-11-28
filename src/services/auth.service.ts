import {
  createOtpChallenge,
  incrementOtpAttempts,
  resendOtpChallenge,
  verifyOtp,
} from "@/domain/policies";
import { err, type Result } from "@/domain/result";
import type { OtpChallenge, User } from "@/domain/types";
import { normalizePhone } from "@/utils/phone";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export class AuthService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  requestOtp(phone: string): Result<OtpChallenge> {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return err("INVALID_PHONE");

    const existing = this.repositories.auth.getOtpChallenge(normalizedPhone);
    if (!existing.ok) return existing;
    if (existing.value) return this.resendOtp(normalizedPhone);

    const challenge = createOtpChallenge(normalizedPhone, this.now());
    if (!challenge.ok) return challenge;
    return this.repositories.auth.putOtpChallenge(challenge.value);
  }

  verifyOtp(phone: string, code: string): Result<User | null> {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return err("INVALID_PHONE");

    const challengeResult =
      this.repositories.auth.getOtpChallenge(normalizedPhone);
    if (!challengeResult.ok) return challengeResult;
    if (!challengeResult.value) return err("INVALID_OTP");

    const verified = verifyOtp(challengeResult.value, code, this.now());
    if (!verified.ok) {
      if (verified.error === "INVALID_OTP") {
        const updated = this.repositories.auth.putOtpChallenge(
          incrementOtpAttempts(challengeResult.value),
        );
        if (!updated.ok) return updated;
      }
      return err(verified.error);
    }

    const deleted = this.repositories.auth.deleteOtpChallenge(normalizedPhone);
    if (!deleted.ok) return deleted;
    return this.repositories.auth.findByPhone(normalizedPhone);
  }

  resendOtp(phone: string): Result<OtpChallenge> {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return err("INVALID_PHONE");

    const challengeResult =
      this.repositories.auth.getOtpChallenge(normalizedPhone);
    if (!challengeResult.ok) return challengeResult;
    if (!challengeResult.value) return err("INVALID_OTP");

    const challenge = resendOtpChallenge(challengeResult.value, this.now());
    if (!challenge.ok) return challenge;
    return this.repositories.auth.putOtpChallenge(challenge.value);
  }

  findByPhone(phone: string): Result<User | null> {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone) return err("INVALID_PHONE");
    return this.repositories.auth.findByPhone(normalizedPhone);
  }

  findById(userId: string): Result<User | null> {
    return this.repositories.auth.findById(userId);
  }
}
