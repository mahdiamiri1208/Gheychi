"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft } from "lucide-react";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { PhoneNumberInput } from "@/components/shared/forms/PhoneNumberInput";
import { routes } from "@/config/routes";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { saveReturnTo, safeReturnTo } from "@/utils/auth-intent";
import { normalizePhone } from "@/utils/phone";
import { saveAuthPhone } from "./auth-flow";
import { loginSchema, type LoginValues } from "./schemas";

export function LoginForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const reauthenticating =
    hydrated &&
    new URLSearchParams(window.location.search).get("reauth") === "1";
  const verifyPath = reauthenticating
    ? `${routes.verify}?reauth=1`
    : routes.verify;
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { phone: "" },
  });

  useEffect(() => {
    const returnTo = new URLSearchParams(window.location.search).get(
      "returnTo",
    );
    if (returnTo) {
      const safePath = safeReturnTo(returnTo);
      if (safePath !== "/") saveReturnTo(safePath);
    }
  }, []);

  const onSubmit = (values: LoginValues) => {
    const phone = normalizePhone(values.phone);
    if (!phone) {
      setError("phone", { message: messages.errors.INVALID_PHONE });
      return;
    }

    const result = services.auth.requestOtp(phone);
    if (!result.ok) {
      if (result.error === "OTP_RESEND_COOLDOWN" && saveAuthPhone(phone)) {
        router.push(verifyPath);
        return;
      }
      setError("phone", { message: messages.errors[result.error] });
      return;
    }

    if (!saveAuthPhone(phone)) {
      setError("phone", { message: messages.errors.INVALID_INPUT });
      return;
    }

    router.push(verifyPath);
  };

  return (
    <main id="main-content" className="space-y-6">
      <header className="space-y-2 text-center">
        <h1 className="text-2xl font-bold leading-8 text-text-strong">
          {messages.auth.loginTitle}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.auth.loginDescription}
        </p>
      </header>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Controller
          name="phone"
          control={control}
          render={({ field }) => (
            <PhoneNumberInput
              {...field}
              disabled={!hydrated || isSubmitting}
              required
              error={errors.phone?.message}
              description={messages.authExtra.phoneHelp}
            />
          )}
        />

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={!hydrated || isSubmitting}
          withArrow={false}
        >
          {messages.auth.sendOtp}
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Button>
      </form>

      <aside className="rounded-2xl bg-indigo-50 p-4 text-center">
        <p className="text-sm font-semibold leading-6 text-indigo-900">
          {messages.authExtra.demoHint}
        </p>
      </aside>

      <p className="text-center text-xs leading-5 text-text-muted">
        {messages.common.demonstrationOnly}
      </p>
    </main>
  );
}
