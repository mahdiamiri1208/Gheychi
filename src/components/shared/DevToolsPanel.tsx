"use client";

import { Clock3, Settings2, UserRound, X } from "lucide-react";
import Link from "next/link";
import { ConfirmationDialog } from "@/components/shared";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { DEMO_SCENARIOS } from "@/mocks/scenarios";
import { appConfig } from "@/config/app";
import { routes } from "@/config/routes";
import { Role } from "@/domain/types";
import { messages } from "@/messages/fa";
import { useHydrated } from "@/hooks/useHydrated";
import { formatJalaliDate } from "@/utils/jalali";
import { toLatinDigits, toPersianDigits } from "@/utils/persian";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useSessionStore } from "@/store/session";
import { useUiStore } from "@/store/ui";
import { useState } from "react";

const roleLabels: Record<Role, string> = {
  CUSTOMER: messages.nav.customer,
  BARBER: messages.nav.barber,
  ADMIN: messages.nav.admin,
};

export function DevToolsPanel() {
  const hydrated = useHydrated();
  const open = useUiStore((state) => state.devToolsOpen);
  const setOpen = useUiStore((state) => state.setDevToolsOpen);
  const database = useDemoDatabaseStore((state) => state.database);
  const resetDatabase = useDemoDatabaseStore((state) => state.resetDatabase);
  const session = useSessionStore((state) => state.session);
  const switchAccount = useSessionStore((state) => state.switchAccount);
  const signOut = useSessionStore((state) => state.signOut);
  const nowIso = useClockStore((state) => state.nowIso);
  const clockMode = useClockStore((state) => state.mode);
  const jumpToDemo = useClockStore((state) => state.jumpToDemo);
  const resetToReal = useClockStore((state) => state.resetToReal);
  const advanceMinutes = useClockStore((state) => state.advanceMinutes);
  const [confirmReset, setConfirmReset] = useState(false);
  const [customMinutes, setCustomMinutes] = useState("60");
  const parsedCustomMinutes = Number(toLatinDigits(customMinutes));
  const customAdvanceValid =
    Number.isInteger(parsedCustomMinutes) && parsedCustomMinutes > 0;

  if (!appConfig.devTools || !hydrated) return null;
  const activeUser = database.users.find((user) => user.id === session?.userId);
  const activeRole = session?.activeSessionRoles[0];
  const now = new Date(nowIso);
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: appConfig.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-GB", {
    timeZone: appConfig.timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(now);
  const scenarios = [
    {
      href: routes.customer.appointment(
        DEMO_SCENARIOS.appointments.claims.unclaimedGuest,
      ),
      label: messages.dev.scenarioClaim,
    },
    {
      href: routes.customer.appointment(
        DEMO_SCENARIOS.appointments.rating.eligible,
      ),
      label: messages.dev.scenarioRating,
    },
    {
      href: routes.customer.appointment(
        DEMO_SCENARIOS.appointments.bookedDelayRemedy,
      ),
      label: messages.dev.scenarioDelay,
    },
    {
      href: routes.customer.reschedule(
        DEMO_SCENARIOS.appointments.normalReschedule,
      ),
      label: messages.dev.scenarioReschedule,
    },
    {
      href: routes.customer.appointment(
        DEMO_SCENARIOS.appointments.noShow.pending,
      ),
      label: messages.dev.scenarioNoShow,
    },
    {
      href: routes.barber.appointment(
        DEMO_SCENARIOS.appointments.noShow.markAccepted,
      ),
      label: messages.dev.scenarioMarkNoShowCustomer,
    },
    {
      href: routes.barber.appointment(
        DEMO_SCENARIOS.appointments.noShow.markGuest,
      ),
      label: messages.dev.scenarioMarkNoShowGuest,
    },
    {
      href: routes.historicalConfirmation(
        DEMO_SCENARIOS.appointments.confirmation.pending,
      ),
      label: messages.dev.scenarioConfirmation,
    },
    {
      href: routes.admin.application(DEMO_SCENARIOS.applications.pending),
      label: messages.dev.scenarioApplication,
    },
  ];

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="fixed bottom-24 start-4 z-40 shadow-soft md:bottom-6"
        aria-label={messages.dev.title}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        withArrow={false}
      >
        <Settings2 aria-hidden="true" className="size-5" />
        <span className="hidden sm:inline">{messages.dev.title}</span>
      </Button>
      {open ? (
        <Card
          className="fixed bottom-36 start-4 z-50 max-h-[70dvh] w-[min(24rem,calc(100vw-2rem))] overflow-y-auto p-4 md:bottom-20"
          role="dialog"
          aria-label={messages.dev.title}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">{messages.dev.title}</h2>
              <p className="mt-1 text-xs leading-5 text-text-muted">
                {messages.dev.description}
              </p>
            </div>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={messages.common.close}
              onClick={() => setOpen(false)}
              withArrow={false}
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>
          <div className="mt-5 space-y-4">
            <Select
              label={messages.dev.account}
              value={session?.userId ?? ""}
              placeholder={messages.dev.guest}
              onValueChange={(userId) => switchAccount(userId)}
              options={database.users.map((user) => ({
                value: user.id,
                label: `${database.customers.find((customer) => customer.userId === user.id)?.name ?? database.barbers.find((barber) => barber.userId === user.id)?.name ?? messages.foundation.account} · ${user.roles.map((role) => roleLabels[role]).join("، ")}`,
              }))}
            />
            {activeUser && activeUser.roles.length > 1 ? (
              <Select
                label={messages.dev.activeRole}
                value={activeRole ?? activeUser.roles[0]}
                onValueChange={(role) =>
                  switchAccount(activeUser.id, role as Role)
                }
                options={activeUser.roles.map((role) => ({
                  value: role,
                  label: roleLabels[role],
                }))}
              />
            ) : null}
            <div className="rounded-2xl bg-indigo-50 p-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-indigo-900">
                <Clock3 aria-hidden="true" className="size-4" />
                <span>{messages.dev.clock}</span>
                <span className="ms-auto text-xs text-text-muted">
                  {clockMode === "real"
                    ? messages.dev.realTime
                    : messages.dev.manualTime}
                </span>
              </div>
              <p className="mt-2 text-sm text-text-body">
                {formatJalaliDate(date)}
              </p>
              <p dir="ltr" className="text-start font-semibold text-indigo-900">
                {toPersianDigits(time)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={jumpToDemo}
                  withArrow={false}
                >
                  {messages.dev.jumpToDemo}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => advanceMinutes(15)}
                  withArrow={false}
                >
                  {messages.dev.advance}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={resetToReal}
                  withArrow={false}
                >
                  {messages.dev.resetClock}
                </Button>
              </div>
              <div className="mt-3 space-y-2 border-t border-indigo-100 pt-3">
                <Input
                  label={messages.dev.customMinutes}
                  value={customMinutes}
                  onChange={(event) => setCustomMinutes(event.target.value)}
                  inputMode="numeric"
                  dir="ltr"
                  className="text-start tabular-nums"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  fullWidth
                  disabled={!customAdvanceValid}
                  onClick={() => advanceMinutes(parsedCustomMinutes)}
                  withArrow={false}
                >
                  {messages.dev.customAdvance}
                </Button>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-bold">
                {messages.dev.scenarioLinks}
              </h3>
              <div className="mt-2 grid gap-1">
                {scenarios.map((scenario) => (
                  <Link
                    key={scenario.href}
                    href={scenario.href}
                    className="min-h-11 rounded-xl px-3 py-3 text-sm text-indigo-700 transition-colors hover:bg-indigo-50"
                    onClick={() => setOpen(false)}
                  >
                    {scenario.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-indigo-100 pt-4">
              {session ? (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  withArrow={false}
                  onClick={() => signOut()}
                >
                  <UserRound aria-hidden="true" className="size-4" />
                  {messages.common.logout}
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="danger"
                withArrow={false}
                onClick={() => setConfirmReset(true)}
              >
                {messages.dev.resetData}
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
      <ConfirmationDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title={messages.dev.resetData}
        description={messages.dev.resetDescription}
        confirmLabel={messages.dev.resetData}
        tone="danger"
        onConfirm={() => {
          resetDatabase();
          signOut();
          setConfirmReset(false);
        }}
      />
    </>
  );
}
