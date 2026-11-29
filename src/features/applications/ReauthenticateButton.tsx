"use client";

import { KeyRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import type { DomainErrorCode } from "@/domain/result";
import { messages } from "@/messages/fa";
import { beginReauthentication } from "@/features/auth/auth-flow";

export function ReauthenticateButton({
  returnTo,
  fullWidth = false,
}: {
  returnTo?: string;
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<DomainErrorCode | null>(null);

  const start = () => {
    if (pending) return;
    setPending(true);
    setError(null);
    const destination =
      returnTo ?? `${window.location.pathname}${window.location.search}`;
    const result = beginReauthentication(destination);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      notify({ title: messages.errors[result.error], tone: "error" });
      return;
    }
    router.push(`${routes.verify}?reauth=1`);
  };

  return (
    <div className="w-full space-y-2">
      <Button
        type="button"
        loading={pending}
        fullWidth={fullWidth}
        withArrow={false}
        onClick={start}
      >
        <KeyRound aria-hidden="true" className="size-4" />
        {messages.auth.reauthenticate}
      </Button>
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger">
          {messages.errors[error]}
        </p>
      ) : null}
    </div>
  );
}
