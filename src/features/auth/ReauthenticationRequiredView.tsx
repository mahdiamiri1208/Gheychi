"use client";

import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import type { DomainErrorCode } from "@/domain/result";
import { messages } from "@/messages/fa";
import { beginReauthentication } from "./auth-flow";

export function ReauthenticationRequiredView() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);

  const reauthenticate = () => {
    if (pending) return;
    setPending(true);
    setError(null);
    const returnTo = `${window.location.pathname}${window.location.search}`;
    const result = beginReauthentication(returnTo);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    router.push(`${routes.verify}?reauth=1`);
  };

  return (
    <main className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <Card className="max-w-lg text-center">
        <div className="mx-auto mb-5 inline-flex size-16 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-700">
          <KeyRound aria-hidden="true" className="size-7" />
        </div>
        <h1 className="text-2xl font-bold text-text-strong">
          {messages.auth.reauthenticationRequiredTitle}
        </h1>
        <p className="mt-3 text-sm leading-7 text-text-muted">
          {messages.applications.activationDescription}
        </p>
        {error ? (
          <p
            role="alert"
            className="mt-5 rounded-2xl bg-danger-soft p-4 text-sm font-medium text-danger"
          >
            {messages.errors[error]}
          </p>
        ) : null}
        <Button
          type="button"
          className="mt-7"
          loading={pending}
          onClick={reauthenticate}
        >
          {messages.auth.reauthenticate}
        </Button>
      </Card>
    </main>
  );
}
