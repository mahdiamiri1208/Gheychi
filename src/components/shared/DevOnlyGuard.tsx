"use client";

import { NotFoundView } from "@/components/shared";
import { appConfig } from "@/config/app";

export function DevOnlyGuard({ children }: { children: React.ReactNode }) {
  if (!appConfig.devTools) return <NotFoundView />;
  return children;
}
