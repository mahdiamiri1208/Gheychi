"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { AccessDeniedView, LoadingSkeleton } from "@/components/shared";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { ReauthenticationRequiredView } from "@/features/auth/ReauthenticationRequiredView";
import { useHydrated } from "@/hooks/useHydrated";
import { readBookingIntent, saveReturnTo } from "@/utils/auth-intent";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

interface RequireSessionProps {
  role?: Role;
  children: React.ReactNode;
}

export function RequireSession({ role, children }: RequireSessionProps) {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const database = useDemoDatabaseStore((state) => state.database);
  const redirecting = useRef(false);

  useEffect(() => {
    if (!hydrated || session?.authenticated || redirecting.current) return;
    redirecting.current = true;
    const returnTo = `${window.location.pathname}${window.location.search}`;
    saveReturnTo(returnTo);
    readBookingIntent();
    router.replace(`${routes.login}?returnTo=${encodeURIComponent(returnTo)}`);
  }, [hydrated, router, session]);

  if (!hydrated) {
    return (
      <main className="container-page py-10" aria-busy="true">
        <LoadingSkeleton />
      </main>
    );
  }

  if (!session?.authenticated) {
    return (
      <main className="container-page py-10" aria-busy="true">
        <LoadingSkeleton />
      </main>
    );
  }

  if (role && !session.activeSessionRoles.includes(role)) {
    const account = database.users.find((user) => user.id === session.userId);
    if (account?.roles.includes(role)) {
      return <ReauthenticationRequiredView />;
    }
    return <AccessDeniedView />;
  }

  return children;
}
