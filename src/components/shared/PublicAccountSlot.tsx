"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserAccountMenu } from "@/components/shared";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { useHydrated } from "@/hooks/useHydrated";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";

export function PublicAccountSlot() {
  const router = useRouter();
  const hydrated = useHydrated();
  const session = useSessionStore((state) => state.session);
  const signOut = useSessionStore((state) => state.signOut);
  const customers = useDemoDatabaseStore((state) => state.database.customers);

  if (!hydrated || !session?.authenticated) {
    return (
      <Button
        asChild
        variant="outline"
        withArrow={false}
        className="border-white/20 bg-white/10 text-white hover:bg-white/15"
      >
        <Link href={routes.login}>{messages.common.login}</Link>
      </Button>
    );
  }

  const customer = customers.find(
    (candidate) => candidate.userId === session.userId,
  );
  const activeRole = session.activeSessionRoles[0];
  const profileHref =
    activeRole === "BARBER"
      ? routes.barber.profile
      : activeRole === "ADMIN"
        ? routes.admin.dashboard
        : routes.customer.profile;

  return (
    <UserAccountMenu
      name={customer?.name ?? messages.foundation.account}
      roleLabel={
        activeRole === "BARBER"
          ? messages.nav.barber
          : activeRole === "ADMIN"
            ? messages.nav.admin
            : messages.nav.customer
      }
      profileHref={profileHref}
      className="text-white hover:bg-white/10"
      onLogout={() => {
        signOut();
        router.push(routes.home);
      }}
    />
  );
}
