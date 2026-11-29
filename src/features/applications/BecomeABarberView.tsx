"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Scissors } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  EmptyState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import { ApplicationStatus, Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { useSessionStore } from "@/store/session";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";
import {
  barberApplicationSchema,
  type BarberApplicationValues,
} from "./schemas";
import { useBarberApplications } from "./useBarberApplications";

export function BecomeABarberView() {
  const state = useBarberApplications();
  const session = useSessionStore((store) => store.session);
  const [submitted, setSubmitted] = useState(false);
  const copy = messages.applications;

  if (state.status === "loading") return <LoadingSkeleton rows={3} />;
  if (state.status === "error") {
    return (
      <EmptyState
        title={messages.common.errorTitle}
        description={messages.errors[state.error]}
        action={
          <Button type="button" variant="outline" onClick={state.retry}>
            {messages.common.retry}
          </Button>
        }
      />
    );
  }

  const { user, barber, applications } = state.data;
  const pending = applications.some(
    (application) => application.status === ApplicationStatus.PENDING,
  );
  const alreadyBarber = user.roles.includes(Role.BARBER) || barber !== null;
  const hasActiveBarber = Boolean(
    session?.activeSessionRoles.includes(Role.BARBER),
  );

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
          {copy.formTitle}
        </h1>
        <p className="max-w-2xl text-sm leading-7 text-text-muted">
          {copy.formDescription}
        </p>
        <Button asChild variant="outline" size="sm" withArrow={false}>
          <Link href={routes.customer.applications}>
            {copy.previousApplications}
          </Link>
        </Button>
      </header>

      {submitted ? (
        <Card
          role="status"
          className="border-success/30 bg-success-soft text-success"
        >
          <p className="font-bold">{copy.success}</p>
        </Card>
      ) : null}

      {pending ? (
        <EmptyState
          title={copy.pendingTitle}
          description={copy.pendingDescription}
          icon={<Scissors aria-hidden="true" className="size-6" />}
          action={
            <Button asChild variant="outline" withArrow={false}>
              <Link href={routes.customer.applications}>
                {copy.previousApplications}
              </Link>
            </Button>
          }
        />
      ) : alreadyBarber ? (
        <EmptyState
          title={copy.alreadyBarberTitle}
          description={copy.alreadyBarberDescription}
          icon={<Scissors aria-hidden="true" className="size-6" />}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="outline" withArrow={false}>
                <Link href={routes.customer.applications}>
                  {copy.previousApplications}
                </Link>
              </Button>
              {hasActiveBarber ? (
                <Button asChild withArrow={false}>
                  <Link href={routes.barber.dashboard}>{copy.goWorkspace}</Link>
                </Button>
              ) : null}
            </div>
          }
        />
      ) : !user.phoneVerified ? (
        <EmptyState
          title={messages.errors.APPLICATION_INVALID}
          description={copy.verifiedPhoneHelp}
          icon={<Scissors aria-hidden="true" className="size-6" />}
        />
      ) : session ? (
        <ApplicationForm
          userId={session.userId}
          phone={user.phone}
          onSubmitted={() => setSubmitted(true)}
        />
      ) : null}
    </div>
  );
}

function ApplicationForm({
  userId,
  phone,
  onSubmitted,
}: {
  userId: string;
  phone: string;
  onSubmitted: () => void;
}) {
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BarberApplicationValues>({
    resolver: zodResolver(barberApplicationSchema),
    defaultValues: {
      name: "",
      workStartTime: "09:00",
      workEndTime: "18:00",
    },
  });
  const copy = messages.applications;

  const submit = (values: BarberApplicationValues) => {
    if (isSubmitting) return;
    const result = services.applications.submit(
      {
        id: `app-${globalThis.crypto.randomUUID()}`,
        userId,
        ...values,
      },
      useSessionStore.getState().session!,
    );
    if (!result.ok) {
      setError("root", { message: messages.errors[result.error] });
      return;
    }
    notify({ title: copy.success, tone: "success" });
    onSubmitted();
  };

  return (
    <Card>
      <form noValidate onSubmit={handleSubmit(submit)} className="space-y-5">
        <Input
          label={copy.publicName}
          placeholder={copy.publicNamePlaceholder}
          autoComplete="organization"
          required
          error={errors.name?.message}
          {...control.register("name")}
        />

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-text-strong">
            {copy.defaultHours}
          </legend>
          <p className="text-xs leading-5 text-text-muted">{copy.hoursHelp}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              name="workStartTime"
              control={control}
              render={({ field }) => (
                <Input
                  label={messages.components.time.start}
                  dir="ltr"
                  inputMode="text"
                  autoComplete="off"
                  maxLength={5}
                  required
                  className="text-center tabular-nums"
                  value={toPersianDigits(field.value)}
                  error={errors.workStartTime?.message}
                  onBlur={field.onBlur}
                  onChange={(event) =>
                    field.onChange(
                      toLatinDigits(event.target.value)
                        .replace(/[^\d:]/g, "")
                        .slice(0, 5),
                    )
                  }
                />
              )}
            />
            <Controller
              name="workEndTime"
              control={control}
              render={({ field }) => (
                <Input
                  label={messages.components.time.end}
                  dir="ltr"
                  inputMode="text"
                  autoComplete="off"
                  maxLength={5}
                  required
                  className="text-center tabular-nums"
                  value={toPersianDigits(field.value)}
                  error={errors.workEndTime?.message}
                  onBlur={field.onBlur}
                  onChange={(event) =>
                    field.onChange(
                      toLatinDigits(event.target.value)
                        .replace(/[^\d:]/g, "")
                        .slice(0, 5),
                    )
                  }
                />
              )}
            />
          </div>
        </fieldset>

        <div className="rounded-2xl bg-indigo-50 p-4">
          <p className="text-xs text-text-muted">{copy.verifiedPhone}</p>
          <p className="mt-1 font-bold text-text-strong" dir="ltr">
            {toPersianDigits(phone)}
          </p>
          <p className="mt-2 text-xs leading-5 text-text-muted">
            {copy.verifiedPhoneHelp}
          </p>
        </div>

        {errors.root?.message ? (
          <p
            role="alert"
            className="rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger"
          >
            {errors.root.message}
          </p>
        ) : null}

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button asChild variant="ghost" withArrow={false}>
            <Link href={routes.customer.dashboard}>{copy.cancel}</Link>
          </Button>
          <Button type="submit" loading={isSubmitting} withArrow={false}>
            {copy.submit}
          </Button>
        </div>
      </form>
    </Card>
  );
}
