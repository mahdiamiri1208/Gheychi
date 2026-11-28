"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertTriangle,
  CheckCircle2,
  LogOut,
  Scissors,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Badge } from "@/components/ui/Badge";
import { Button, Card, Input, notify } from "@/components/ui";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { routes } from "@/config/routes";
import { Role, type Customer, type User } from "@/domain/types";
import type { DomainErrorCode } from "@/domain/result";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useSessionStore } from "@/store/session";
import { maskPhone } from "@/utils/phone";
import { toPersianDigits } from "@/utils/persian";
import { useCustomerProfile } from "./useCustomerProfile";

const profileSchema = z.object({
  name: z.string().trim().min(1, { message: messages.validation.nameRequired }),
});

type ProfileValues = z.infer<typeof profileSchema>;

const roleLabels: Record<Role, string> = {
  CUSTOMER: messages.nav.customer,
  BARBER: messages.nav.barber,
  ADMIN: messages.nav.admin,
};

function ProfileHeader() {
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
        {messages.customer.profileTitle}
      </h1>
      <p className="text-sm leading-6 text-text-muted sm:text-base">
        {messages.customer.profileDescription}
      </p>
    </header>
  );
}

export function CustomerProfileView() {
  const state = useCustomerProfile();

  return (
    <div className="space-y-6">
      <ProfileHeader />
      {state.status === "loading" ? <LoadingSkeleton rows={2} /> : null}
      {state.status === "error" ? (
        <ErrorState
          description={messages.errors[state.error]}
          onRetry={state.retry}
          retrying={false}
        />
      ) : null}
      {state.status === "empty" ? (
        <EmptyState
          title={messages.errors.PROFILE_REQUIRED}
          description={messages.auth.completeProfileDescription}
          icon={<UserRound aria-hidden="true" className="size-6" />}
          action={
            <Button asChild withArrow={false}>
              <Link href={routes.completeProfile}>
                {messages.auth.completeProfileTitle}
              </Link>
            </Button>
          }
        />
      ) : null}
      {state.status === "ready" ? (
        <ProfileContent customer={state.data.customer} user={state.data.user} />
      ) : null}
    </div>
  );
}

function ProfileContent({
  customer,
  user,
}: {
  customer: Customer;
  user: User;
}) {
  const router = useRouter();
  const signOut = useSessionStore((state) => state.signOut);
  const [saveError, setSaveError] = useState<DomainErrorCode | null>(null);
  const [saved, setSaved] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: customer.name },
  });

  const onSubmit = (values: ProfileValues) => {
    setSaveError(null);
    setSaved(false);
    const result = services.customerProfiles.updateName(
      customer.id,
      values.name,
    );
    if (!result.ok) {
      setSaveError(result.error);
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }

    reset({ name: result.value.name });
    setSaved(true);
    notify({ title: messages.customer.profileSaved });
  };

  const handleSignOut = () => {
    signOut();
    router.push(routes.home);
  };

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-3">
      <Card className="space-y-5 lg:col-span-2">
        <h2 className="text-lg font-bold leading-7 text-text-strong">
          {messages.auth.displayName}
        </h2>
        <form
          noValidate
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-5"
        >
          <Input
            label={messages.auth.displayName}
            placeholder={messages.auth.displayNamePlaceholder}
            description={messages.authExtra.nameHelp}
            error={errors.name?.message}
            autoComplete="name"
            required
            disabled={isSubmitting}
            {...register("name")}
          />
          {saveError ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl bg-danger-soft p-4 text-danger"
            >
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
              />
              <p className="text-sm leading-6">{messages.errors[saveError]}</p>
            </div>
          ) : null}
          {saved && !isDirty ? (
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl bg-success-soft p-4 text-success"
            >
              <CheckCircle2
                aria-hidden="true"
                className="mt-0.5 size-5 shrink-0"
              />
              <p className="text-sm leading-6">
                {messages.customer.profileSaved}
              </p>
            </div>
          ) : null}
          <Button
            type="submit"
            loading={isSubmitting}
            disabled={!isDirty}
            className="w-full sm:w-auto"
            withArrow={false}
          >
            {messages.auth.saveProfile}
          </Button>
        </form>
      </Card>

      <div className="min-w-0 space-y-5">
        <Card className="space-y-5">
          <h2 className="text-lg font-bold leading-7 text-text-strong">
            {messages.foundation.account}
          </h2>
          <Input
            label={
              user.phoneVerified
                ? messages.authExtra.verifiedPhone
                : messages.auth.phoneLabel
            }
            value={maskPhone(customer.phone)}
            readOnly
            dir="ltr"
            className="text-start tabular-nums"
          />
          <Input
            label={messages.customer.accountIdentity}
            value={toPersianDigits(user.id)}
            readOnly
            dir="ltr"
            className="text-start tabular-nums"
          />
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-strong">
              {messages.authExtra.roles}
            </h3>
            <ul
              aria-label={messages.authExtra.roles}
              className="flex flex-wrap gap-2"
            >
              {user.roles.map((role) => (
                <li key={role}>
                  <Badge variant="brand">{roleLabels[role]}</Badge>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card className="space-y-3">
          <Button asChild variant="secondary" fullWidth withArrow={false}>
            <Link href={routes.customer.becomeABarber}>
              <Scissors aria-hidden="true" className="size-4" />
              {messages.customer.becomeBarber}
            </Link>
          </Button>
          <Button
            type="button"
            variant="outline"
            fullWidth
            withArrow={false}
            onClick={handleSignOut}
          >
            <LogOut aria-hidden="true" className="size-4" />
            {messages.customer.signOut}
          </Button>
        </Card>
      </div>
    </div>
  );
}
