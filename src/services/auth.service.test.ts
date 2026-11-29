import { describe, expect, it } from "vitest";
import { policy } from "@/config/policy";
import { createClientRepository } from "@/repositories/mock";
import { tehranIso } from "@/test/time";
import { createApplicationServices, createServiceRepositoryBundle } from ".";

const phone = "09121000002";

function setup() {
  const client = createClientRepository();
  let now = new Date(tehranIso("2026-11-28", "08:00:00"));
  const services = createApplicationServices(
    createServiceRepositoryBundle(client),
    () => now,
  );
  return {
    services,
    advanceSeconds: (seconds: number) => {
      now = new Date(now.getTime() + seconds * 1000);
    },
  };
}

describe("AuthService OTP request", () => {
  it("does not reset an existing challenge during the resend cooldown", () => {
    const { services } = setup();
    expect(services.auth.requestOtp(phone).ok).toBe(true);
    expect(services.auth.verifyOtp(phone, "000000")).toEqual({
      ok: false,
      error: "INVALID_OTP",
    });

    expect(services.auth.requestOtp(phone)).toEqual({
      ok: false,
      error: "OTP_RESEND_COOLDOWN",
    });
  });

  it("allows a fresh challenge only after the cooldown", () => {
    const { services, advanceSeconds } = setup();
    expect(services.auth.requestOtp(phone).ok).toBe(true);
    advanceSeconds(policy.OTP_RESEND_COOLDOWN_SECONDS);

    const result = services.auth.requestOtp(phone);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.attempts).toBe(0);
  });

  it("expires the OTP at the configured TTL boundary", () => {
    const { services, advanceSeconds } = setup();
    expect(services.auth.requestOtp(phone).ok).toBe(true);
    advanceSeconds(policy.OTP_TTL_MINUTES * 60);

    expect(services.auth.verifyOtp(phone, policy.MOCK_OTP)).toEqual({
      ok: false,
      error: "OTP_EXPIRED",
    });
  });

  it("locks verification after five incorrect attempts", () => {
    const { services } = setup();
    expect(services.auth.requestOtp(phone).ok).toBe(true);
    for (let attempt = 0; attempt < policy.OTP_MAX_ATTEMPTS; attempt += 1) {
      expect(services.auth.verifyOtp(phone, "000000")).toEqual({
        ok: false,
        error: "INVALID_OTP",
      });
    }

    expect(services.auth.verifyOtp(phone, policy.MOCK_OTP)).toEqual({
      ok: false,
      error: "OTP_ATTEMPTS_EXCEEDED",
    });
  });
});
