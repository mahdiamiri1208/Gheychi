"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Controller, useForm } from "react-hook-form";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { notify } from "@/components/ui/Toast";
import { LoadingSkeleton } from "@/components/shared/states/StateViews";
import { OTPInput } from "@/components/shared/forms/OTPInput";
import { appConfig } from "@/config/app";
import { policy } from "@/config/policy";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { clearReturnTo } from "@/utils/auth-intent";
import { maskPhone } from "@/utils/phone";
import { toPersianDigits } from "@/utils/persian";
import {
  clearAuthPhone,
  completeVerifiedReauthentication,
  isCustomerDestination,
  readAuthPhone,
  readPostAuthDestination,
  signInVerifiedAccount,
} from "./auth-flow";
import { verifySchema, type VerifyValues } from "./schemas";

function NoChallenge() {
  return (
    <main id="main-content" className="space-y-6 text-center">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold leading-8 text-text-strong">
          {messages.auth.verifyTitle}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.authExtra.noChallenge}
        </p>
      </header>
      <Button asChild variant="outline" fullWidth withArrow={false}>
        <Link href={routes.login}>{messages.common.back}</Link>
      </Button>
    </main>
  );
}

function subscribeToAuthPhone() {
  return () => undefined;
}

function countdownTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return toPersianDigits(
    `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`,
  );
}

export function VerifyForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const nowIso = useClockStore((state) => state.nowIso);
  const advanceMinutes = useClockStore((state) => state.advanceMinutes);
  const database = useDemoDatabaseStore((state) => state.database);
  const phone = useSyncExternalStore(
    subscribeToAuthPhone,
    () => (hydrated ? readAuthPhone() : null),
    () => null,
  );
  const challenge = phone
    ? (database.otpChallenges.find((candidate) => candidate.phone === phone) ??
      null)
    : null;
  const reauthenticating =
    hydrated &&
    new URLSearchParams(window.location.search).get("reauth") === "1";
  const [resending, setResending] = useState(false);
  const {
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<VerifyValues>({
    resolver: zodResolver(verifySchema),
    defaultValues: { otp: "" },
  });

  useEffect(() => {
    const timer = window.setInterval(
      () => useClockStore.getState().tick(),
      1000,
    );
    return () => window.clearInterval(timer);
  }, []);

  const resendRemaining = challenge
    ? Math.max(
        0,
        Math.ceil(
          (new Date(challenge.resendAvailableAt).getTime() -
            new Date(nowIso).getTime()) /
            1000,
        ),
      )
    : 0;
  const attemptsRemaining = challenge
    ? Math.max(0, policy.OTP_MAX_ATTEMPTS - challenge.attempts)
    : 0;
  const busy = isSubmitting || resending;

  const onSubmit = (values: VerifyValues) => {
    if (!phone) return;
    clearErrors();

    const result = services.auth.verifyOtp(phone, values.otp);
    if (!result.ok) {
      setError("root", { message: messages.errors[result.error] });
      return;
    }

    const account = reauthenticating
      ? completeVerifiedReauthentication(phone)
      : signInVerifiedAccount(phone);
    if (!account.ok) {
      setError("root", { message: messages.errors[account.error] });
      return;
    }

    clearAuthPhone();
    if (reauthenticating) {
      const destination = readPostAuthDestination(account.value.activeRole);
      clearReturnTo();
      router.replace(destination);
      return;
    }

    const profile = services.customerProfiles.getByUserId(
      account.value.user.id,
    );
    if (!profile.ok) {
      setError("root", { message: messages.errors[profile.error] });
      return;
    }

    if (
      !profile.value &&
      (isCustomerDestination() || account.value.activeRole === Role.CUSTOMER)
    ) {
      router.replace(routes.completeProfile);
      return;
    }

    const destination = readPostAuthDestination(account.value.activeRole);
    clearReturnTo();
    router.replace(destination);
  };

  const onResend = () => {
    if (!phone) return;
    clearErrors();
    setResending(true);
    const result = services.auth.resendOtp(phone);
    setResending(false);

    if (!result.ok) {
      setError("root", { message: messages.errors[result.error] });
      return;
    }

    reset({ otp: "" });
    notify({ title: messages.authExtra.sentTo, tone: "success" });
  };

  const advanceDemoClock = (minutes: number) => {
    advanceMinutes(minutes);
  };

  if (!hydrated) {
    return (
      <main id="main-content" aria-busy="true">
        <LoadingSkeleton />
      </main>
    );
  }

  if (!phone || !challenge) return <NoChallenge />;

  return (
    <main id="main-content" className="space-y-6">
      <header className="space-y-3 text-center">
        <h1 className="text-2xl font-bold leading-8 text-text-strong">
          {messages.auth.verifyTitle}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {reauthenticating
            ? messages.auth.reauthenticationRequired
            : messages.auth.verifyDescription}
        </p>
        <p className="flex flex-wrap items-center justify-center gap-1 text-sm text-text-body">
          <span>{messages.authExtra.verifyFor}</span>
          <bdi dir="ltr" className="font-bold tabular-nums text-text-strong">
            {maskPhone(phone)}
          </bdi>
          <span>{messages.authExtra.sentTo}</span>
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          withArrow={false}
          onClick={() =>
            router.push(
              reauthenticating ? `${routes.login}?reauth=1` : routes.login,
            )
          }
        >
          {messages.auth.changePhone}
        </Button>
      </header>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="space-y-2">
          <p className="text-center text-sm font-semibold text-text-strong">
            {messages.auth.otpLabel}
          </p>
          <Controller
            name="otp"
            control={control}
            render={({ field }) => (
              <OTPInput
                name={field.name}
                value={field.value}
                onChange={field.onChange}
                disabled={busy}
                invalid={Boolean(errors.otp?.message || errors.root?.message)}
                error={errors.otp?.message ?? errors.root?.message}
                autoFocus
                className="[&_[role=group]]:gap-0.5 [&_input]:size-11 sm:[&_[role=group]]:gap-3 sm:[&_input]:size-14"
              />
            )}
          />
          <p className="text-center text-xs leading-5 text-text-muted">
            {messages.authExtra.otpExpires}
          </p>
        </div>

        {challenge.attempts > 0 ? (
          <p
            className="rounded-xl bg-indigo-50 px-3 py-2 text-center text-xs font-medium text-indigo-900"
            aria-live="polite"
          >
            {messages.authExtra.remainingAttempts}:{" "}
            <bdi dir="ltr" className="tabular-nums">
              {toPersianDigits(attemptsRemaining)} /{" "}
              {toPersianDigits(policy.OTP_MAX_ATTEMPTS)}
            </bdi>
          </p>
        ) : null}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          {messages.auth.verify}
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={resending}
            disabled={isSubmitting}
            onClick={onResend}
            withArrow={false}
          >
            {messages.auth.resend}
          </Button>
          {resendRemaining > 0 ? (
            <p className="text-xs text-text-muted" aria-live="polite">
              {messages.auth.resendIn}{" "}
              <bdi dir="ltr" className="tabular-nums text-text-strong">
                {countdownTime(resendRemaining)}
              </bdi>
            </p>
          ) : null}
        </div>
      </form>

      <details className="rounded-2xl border border-indigo-100 bg-surface-soft p-4">
        <summary className="min-h-11 cursor-pointer rounded-xl text-sm font-semibold text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          {messages.authExtra.scenariosTitle}
        </summary>
        <div className="space-y-3 pt-3 text-xs leading-6 text-text-muted">
          <p>{messages.authExtra.scenariosDescription}</p>
          <p className="font-semibold text-indigo-900">
            {messages.auth.mockOtpHint}
          </p>
          <ul className="list-disc space-y-1 ps-5">
            <li>{messages.authExtra.incorrectScenario}</li>
            <li>{messages.authExtra.expiredScenario}</li>
            <li>{messages.authExtra.cooldownScenario}</li>
            <li>{messages.authExtra.attemptsScenario}</li>
          </ul>
          {appConfig.devTools ? (
            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                variant="soft"
                size="sm"
                disabled={busy}
                onClick={() => advanceDemoClock(policy.OTP_TTL_MINUTES)}
                withArrow={false}
              >
                {messages.authExtra.expiredScenario}
              </Button>
              <Button
                type="button"
                variant="soft"
                size="sm"
                disabled={busy}
                onClick={() =>
                  advanceDemoClock(policy.OTP_RESEND_COOLDOWN_SECONDS / 60)
                }
                withArrow={false}
              >
                {messages.authExtra.passCooldownScenario}
              </Button>
            </div>
          ) : null}
        </div>
      </details>
    </main>
  );
}
