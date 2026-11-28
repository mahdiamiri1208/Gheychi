"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarDays,
  Clock3,
  Scissors,
  TimerOff,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { Role } from "@/domain/types";
import { toPersianDigits } from "@/utils/persian";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { BarberPageHeader } from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

const roleLabels = {
  [Role.CUSTOMER]: messages.nav.customer,
  [Role.BARBER]: messages.nav.barber,
  [Role.ADMIN]: messages.nav.admin,
};

export function BarberProfileView() {
  const { data } = useBarberWorkspace();
  const router = useRouter();
  const session = useSessionStore((state) => state.session);
  const switchActiveRole = useSessionStore((state) => state.switchActiveRole);
  const user = useDemoDatabaseStore((state) =>
    state.database.users.find(
      (candidate) => candidate.id === data.barber.userId,
    ),
  );
  const copy = messages.barber.profile;
  const canSwitchToCustomer =
    session?.activeSessionRoles.includes(Role.CUSTOMER) ?? false;
  const facts = [
    {
      label: copy.barberId,
      value: toPersianDigits(data.barber.id),
      icon: <UserRound />,
    },
    {
      label: copy.phone,
      value: toPersianDigits(data.barber.phone),
      icon: <Clock3 />,
      ltr: true,
    },
    {
      label: copy.defaultHours,
      value: `${toPersianDigits(data.barber.workStartTime)} تا ${toPersianDigits(data.barber.workEndTime)}`,
      icon: <Clock3 />,
      ltr: true,
    },
  ];

  return (
    <div className="space-y-6">
      <BarberPageHeader title={copy.title} description={copy.description} />
      <Card>
        <CardHeader>
          <CardTitle>{data.barber.name}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <p className="rounded-2xl bg-indigo-50 p-3 text-sm text-text-muted">
            {copy.readOnly}
          </p>
          <dl className="grid gap-4 sm:grid-cols-3">
            {facts.map((fact) => (
              <div
                key={fact.label}
                className="rounded-2xl border border-indigo-100 p-4"
              >
                <span
                  aria-hidden="true"
                  className="text-indigo-600 [&_svg]:size-5"
                >
                  {fact.icon}
                </span>
                <dt className="mt-3 text-xs font-medium text-text-muted">
                  {fact.label}
                </dt>
                <dd
                  dir={fact.ltr ? "ltr" : undefined}
                  className={`mt-1 font-bold text-text-strong ${fact.ltr ? "text-start tabular-nums" : ""}`}
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-text-strong">
                {copy.accountRoles}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {user?.roles.map((role) => (
                  <Badge key={role} variant="neutral">
                    {roleLabels[role]}
                  </Badge>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-strong">
                {copy.activeRoles}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {session?.activeSessionRoles.map((role) => (
                  <Badge key={role} variant="brand">
                    {roleLabels[role]}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            href: routes.barber.services,
            label: copy.manageServices,
            icon: <Scissors />,
          },
          {
            href: routes.barber.schedule,
            label: copy.manageSchedule,
            icon: <CalendarDays />,
          },
          {
            href: routes.barber.blockedTimes,
            label: copy.manageBlockedTimes,
            icon: <TimerOff />,
          },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-14 items-center gap-3 rounded-2xl border border-indigo-100 bg-surface px-4 text-sm font-semibold text-indigo-900 shadow-sm hover:bg-indigo-50"
          >
            <span aria-hidden="true" className="text-indigo-600 [&_svg]:size-5">
              {item.icon}
            </span>
            {item.label}
          </Link>
        ))}
      </div>

      {canSwitchToCustomer ? (
        <Button
          type="button"
          variant="outline"
          withArrow={false}
          onClick={() => {
            switchActiveRole(Role.CUSTOMER);
            router.push(routes.customer.dashboard);
          }}
        >
          <ArrowLeftRight aria-hidden="true" className="size-4" />
          {copy.switchCustomer}
        </Button>
      ) : null}
    </div>
  );
}
