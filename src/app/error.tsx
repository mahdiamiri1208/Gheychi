"use client";

import { ErrorState } from "@/components/shared";

export default function AppError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="container-page py-10">
      <ErrorState onRetry={reset} />
    </main>
  );
}
