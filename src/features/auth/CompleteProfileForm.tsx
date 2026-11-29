"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Role } from "@/domain/types";
import { notify } from "@/components/ui/Toast";
import {
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { useHydrated } from "@/hooks/useHydrated";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useSessionStore } from "@/store/session";
import { clearReturnTo } from "@/utils/auth-intent";
import { formatPhone, normalizePhone } from "@/utils/phone";
import {
  clearAuthPhone,
  enableCustomerRole,
  readPostAuthDestination,
} from "./auth-flow";
import { completeProfileSchema, type CompleteProfileValues } from "./schemas";

export function CompleteProfileForm() {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const [, setReloadKey] = useState(0);
  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<CompleteProfileValues>({
    resolver: zodResolver(completeProfileSchema),
    defaultValues: { name: "" },
  });

  const accountResult =
    hydrated && session?.authenticated
      ? services.auth.findById(session.userId)
      : null;

  const account = accountResult?.ok ? accountResult.value : null;
  const phone = account ? normalizePhone(account.phone) : null;
  const profileResult = account
    ? services.customerProfiles.getByUserId(account.id)
    : null;
  const existingProfile = profileResult?.ok ? profileResult.value : null;
  const existingProfileId = existingProfile?.id ?? null;

  useEffect(() => {
    if (!existingProfileId) return;
    const destination = readPostAuthDestination(session?.activeSessionRoles[0]);
    clearAuthPhone();
    clearReturnTo();
    router.replace(destination);
  }, [existingProfileId, router, session?.activeSessionRoles]);

  const retry = () => setReloadKey((value) => value + 1);

  const onSubmit = (values: CompleteProfileValues) => {
    if (!account || !phone) {
      setError("root", { message: messages.errors.INVALID_INPUT });
      return;
    }
    clearErrors();
    const destination = readPostAuthDestination(Role.CUSTOMER);

    const roleResult = enableCustomerRole(account.id);
    if (!roleResult.ok) {
      setError("root", { message: messages.errors[roleResult.error] });
      return;
    }

    const result = services.customerProfiles.create({
      id: `customer-${phone}`,
      userId: account.id,
      name: values.name,
    });
    if (!result.ok) {
      setError("root", { message: messages.errors[result.error] });
      return;
    }

    useSessionStore.getState().switchAccount(account.id, Role.CUSTOMER);
    clearAuthPhone();
    clearReturnTo();
    notify({ title: messages.authExtra.profileCreated, tone: "success" });
    router.replace(destination);
  };

  const accountPending = Boolean(
    session?.authenticated &&
    (!accountResult ||
      (accountResult.ok && accountResult.value && !profileResult)),
  );
  const checking = !hydrated || Boolean(existingProfile) || accountPending;

  let loadError: string | null = null;
  if (hydrated) {
    if (!session?.authenticated) loadError = messages.errors.UNAUTHENTICATED;
    else if (!accountResult) loadError = null;
    else if (!accountResult.ok)
      loadError = messages.errors[accountResult.error];
    else if (!accountResult.value) loadError = messages.errors.NOT_FOUND;
    else if (!phone) loadError = messages.errors.INVALID_PHONE;
    else if (!profileResult) loadError = null;
    else if (!profileResult.ok)
      loadError = messages.errors[profileResult.error];
  }

  if (checking) {
    return (
      <main id="main-content" aria-busy="true">
        <LoadingSkeleton />
      </main>
    );
  }

  if (loadError || !account || !phone) {
    return (
      <main id="main-content">
        <h1 className="sr-only">{messages.auth.completeProfileTitle}</h1>
        <ErrorState
          title={messages.common.errorTitle}
          description={loadError ?? messages.common.errorDescription}
          onRetry={retry}
        />
      </main>
    );
  }

  return (
    <main id="main-content" className="space-y-6">
      <header className="space-y-2 text-center">
        <h1 className="text-2xl font-bold leading-8 text-text-strong">
          {messages.auth.completeProfileTitle}
        </h1>
        <p className="text-sm leading-6 text-text-muted">
          {messages.auth.completeProfileDescription}
        </p>
      </header>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label={messages.authExtra.verifiedPhone}
          value={formatPhone(phone)}
          readOnly
          dir="ltr"
          aria-readonly="true"
          className="text-start tabular-nums"
        />
        <Input
          {...register("name")}
          label={messages.auth.displayName}
          placeholder={messages.auth.displayNamePlaceholder}
          description={messages.authExtra.nameHelp}
          autoComplete="name"
          disabled={isSubmitting}
          required
          error={errors.name?.message}
        />

        {errors.root?.message ? (
          <p role="alert" className="text-sm font-medium text-danger">
            {errors.root.message}
          </p>
        ) : null}

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          {messages.auth.saveProfile}
        </Button>
      </form>
    </main>
  );
}
