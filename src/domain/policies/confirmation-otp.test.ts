import { describe, expect, it } from "vitest";
import { policy } from "@/config/policy";
import { ConfirmationStatus } from "@/domain/types";
import {
  createHistoricalConfirmation,
  createOtpChallenge,
  expireHistoricalConfirmation,
  getHistoricalConfirmationStatus,
  incrementConfirmationAttempts,
  incrementOtpAttempts,
  isValidConfirmationCode,
  rejectHistoricalConfirmation,
  resendOtpChallenge,
  verifyHistoricalConfirmation,
  verifyOtp,
} from "@/domain/policies";
import {
  TEST_DATE,
  TEST_NOW,
  at,
  expectDomainError,
  makeAppointment,
  makeConfirmation,
  makeInternalState,
  makeOtp,
  unwrap,
} from "./test-fixtures";

describe("OTP policy", () => {
  it("creates a normalized mock challenge with a five-minute TTL and 60-second cooldown", () => {
    const result = unwrap(createOtpChallenge("+98 912 345 6789", TEST_NOW));
    expect(result.phone).toBe("09123456789");
    expect(result.code).toBe(policy.MOCK_OTP);
    expect(result.expiresAt).toBe(at(TEST_DATE, "08:05").toISOString());
    expect(result.resendAvailableAt).toBe(at(TEST_DATE, "08:01").toISOString());
    expect(result.attempts).toBe(0);
    expectDomainError(createOtpChallenge("123", TEST_NOW), "INVALID_PHONE");
  });

  it("accepts the mock code and rejects an incorrect code", () => {
    const challenge = makeOtp();
    expect(unwrap(verifyOtp(challenge, policy.MOCK_OTP, TEST_NOW))).toEqual(
      challenge,
    );
    expectDomainError(verifyOtp(challenge, "000000", TEST_NOW), "INVALID_OTP");
  });

  it("expires at exactly five minutes", () => {
    const challenge = makeOtp();
    expect(
      verifyOtp(challenge, policy.MOCK_OTP, at(TEST_DATE, "08:04:59")).ok,
    ).toBe(true);
    expectDomainError(
      verifyOtp(challenge, policy.MOCK_OTP, at(TEST_DATE, "08:05")),
      "OTP_EXPIRED",
    );
  });

  it("allows five attempts and blocks the next verification", () => {
    const challenge = makeOtp({ attempts: policy.OTP_MAX_ATTEMPTS - 1 });
    expectDomainError(verifyOtp(challenge, "000000", TEST_NOW), "INVALID_OTP");
    const incremented = incrementOtpAttempts(challenge);
    expect(incremented.attempts).toBe(policy.OTP_MAX_ATTEMPTS);
    expectDomainError(
      verifyOtp(incremented, policy.MOCK_OTP, TEST_NOW),
      "OTP_ATTEMPTS_EXCEEDED",
    );
    expect(incrementOtpAttempts(incremented).attempts).toBe(
      policy.OTP_MAX_ATTEMPTS,
    );
    expectDomainError(
      verifyOtp(makeOtp({ expiresAt: "invalid" }), policy.MOCK_OTP, TEST_NOW),
      "OTP_EXPIRED",
    );
    expectDomainError(
      resendOtpChallenge(makeOtp({ resendAvailableAt: "invalid" }), TEST_NOW),
      "INVALID_INPUT",
    );
  });

  it("enforces the resend cooldown and resets the challenge at exactly 60 seconds", () => {
    const challenge = makeOtp({ attempts: 3 });
    expectDomainError(
      resendOtpChallenge(challenge, at(TEST_DATE, "08:00:59")),
      "OTP_RESEND_COOLDOWN",
    );
    const resent = unwrap(
      resendOtpChallenge(challenge, at(TEST_DATE, "08:01")),
    );
    expect(resent.createdAt).toBe(at(TEST_DATE, "08:01").toISOString());
    expect(resent.expiresAt).toBe(at(TEST_DATE, "08:06").toISOString());
    expect(resent.resendAvailableAt).toBe(at(TEST_DATE, "08:02").toISOString());
    expect(resent.attempts).toBe(0);
  });
});

function confirmationVerification(
  overrides: Partial<Parameters<typeof verifyHistoricalConfirmation>[0]> = {},
) {
  const appointment = makeAppointment({
    confirmationStatus: ConfirmationStatus.PENDING,
  });
  return verifyHistoricalConfirmation({
    appointment,
    internalState: makeInternalState({
      confirmationCode: "123456",
      confirmationExpiresAt: at(TEST_DATE, "08:15").toISOString(),
    }),
    historicalConfirmation: makeConfirmation(),
    code: "123456",
    now: TEST_NOW,
    ...overrides,
  });
}

describe("historical confirmation policy", () => {
  it("creates a six-digit confirmation valid for 15 minutes", () => {
    const result = unwrap(
      createHistoricalConfirmation("appointment-1", TEST_NOW),
    );
    expect(result.code).toBe(policy.MOCK_OTP);
    expect(result.expiresAt).toBe(at(TEST_DATE, "08:15").toISOString());
    expect(result.attempts).toBe(0);
    expect(isValidConfirmationCode("123456")).toBe(true);
    expect(isValidConfirmationCode("12345")).toBe(false);
    expectDomainError(
      createHistoricalConfirmation("appointment-1", TEST_NOW, "12345"),
      "INVALID_INPUT",
    );
  });

  it("keeps historical statuses independent and expires at the exact boundary", () => {
    const confirmation = makeConfirmation();
    expect(
      unwrap(
        getHistoricalConfirmationStatus(
          ConfirmationStatus.CONFIRMED,
          confirmation,
          TEST_NOW,
        ),
      ),
    ).toBe(ConfirmationStatus.CONFIRMED);
    expect(
      unwrap(
        getHistoricalConfirmationStatus(
          ConfirmationStatus.REJECTED,
          confirmation,
          TEST_NOW,
        ),
      ),
    ).toBe(ConfirmationStatus.REJECTED);
    expect(
      unwrap(
        getHistoricalConfirmationStatus(
          ConfirmationStatus.NOT_REQUIRED,
          null,
          TEST_NOW,
        ),
      ),
    ).toBe(ConfirmationStatus.NOT_REQUIRED);
    expect(
      unwrap(
        getHistoricalConfirmationStatus(
          ConfirmationStatus.PENDING,
          confirmation,
          at(TEST_DATE, "08:14:59"),
        ),
      ),
    ).toBe(ConfirmationStatus.PENDING);
    expect(
      unwrap(
        getHistoricalConfirmationStatus(
          ConfirmationStatus.PENDING,
          confirmation,
          at(TEST_DATE, "08:15"),
        ),
      ),
    ).toBe(ConfirmationStatus.EXPIRED);
  });

  it("verifies the correct code and returns CONFIRMED appointment state", () => {
    const result = unwrap(confirmationVerification());
    expect(result.appointment.status).toBe("BOOKED");
    expect(result.appointment.confirmationStatus).toBe(
      ConfirmationStatus.CONFIRMED,
    );
    expect(result.internalState.confirmationAttempts).toBe(0);
  });

  it("rejects invalid codes, expired confirmations, and exhausted attempts", () => {
    expectDomainError(
      confirmationVerification({ code: "000000" }),
      "CONFIRMATION_INVALID_CODE",
    );
    expectDomainError(
      confirmationVerification({ now: at(TEST_DATE, "08:15") }),
      "CONFIRMATION_EXPIRED",
    );
    expectDomainError(
      confirmationVerification({
        historicalConfirmation: makeConfirmation({ attempts: 5 }),
      }),
      "CONFIRMATION_ATTEMPTS_EXCEEDED",
    );
    expectDomainError(
      confirmationVerification({
        appointment: makeAppointment({
          confirmationStatus: ConfirmationStatus.CONFIRMED,
        }),
      }),
      "CONFIRMATION_NOT_PENDING",
    );
  });

  it("increments attempts up to the configured maximum", () => {
    const confirmation = makeConfirmation({ attempts: 4 });
    expect(incrementConfirmationAttempts(confirmation).attempts).toBe(5);
    expect(
      incrementConfirmationAttempts(makeConfirmation({ attempts: 5 })).attempts,
    ).toBe(5);
  });

  it("provides reject and expire helpers without bypassing status or expiry", () => {
    const confirmation = makeConfirmation();
    expect(
      unwrap(
        rejectHistoricalConfirmation(
          ConfirmationStatus.PENDING,
          confirmation,
          TEST_NOW,
        ),
      ),
    ).toBe(ConfirmationStatus.REJECTED);
    expectDomainError(
      rejectHistoricalConfirmation(
        ConfirmationStatus.CONFIRMED,
        confirmation,
        TEST_NOW,
      ),
      "CONFIRMATION_NOT_PENDING",
    );
    expectDomainError(
      rejectHistoricalConfirmation(
        ConfirmationStatus.PENDING,
        confirmation,
        at(TEST_DATE, "08:15"),
      ),
      "CONFIRMATION_EXPIRED",
    );
    expectDomainError(
      expireHistoricalConfirmation(
        ConfirmationStatus.PENDING,
        confirmation,
        at(TEST_DATE, "08:14:59"),
      ),
      "CONFIRMATION_NOT_PENDING",
    );
    expect(
      unwrap(
        expireHistoricalConfirmation(
          ConfirmationStatus.PENDING,
          confirmation,
          at(TEST_DATE, "08:15"),
        ),
      ),
    ).toBe(ConfirmationStatus.EXPIRED);
  });
});
