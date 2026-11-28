"use client";

import { CalendarDays, Scissors, TicketCheck } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApplicationStatusBadge } from "@/components/shared/badges";
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import {
  Button,
  Card,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { useClockStore } from "@/store/clock";
import { formatJalaliDate } from "@/utils/jalali";
import { CustomerAppointmentCard } from "./CustomerAppointmentCard";
import {
  CUSTOMER_APPOINTMENT_TABS,
  filterCustomerAppointments,
  getRequiredAppointmentAction,
  parseCustomerAppointmentTab,
  type CustomerAppointmentTab,
} from "./customer-appointments";
import { useCustomerAppointments } from "./useCustomerAppointments";

const tabLabels: Record<CustomerAppointmentTab, string> = {
  all: messages.customer.tabs.all,
  upcoming: messages.customer.tabs.upcoming,
  arrived: messages.customer.tabs.arrived,
  completed: messages.customer.tabs.completed,
  cancelled: messages.customer.tabs.cancelled,
  noShow: messages.customer.tabs.noShow,
  actionRequired: messages.customer.tabs.actionRequired,
};

function AppointmentsHeader() {
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-bold leading-9 text-text-strong sm:text-3xl">
        {messages.customer.appointmentsTitle}
      </h1>
      <p className="text-sm leading-6 text-text-muted sm:text-base">
        {messages.customer.appointmentsDescription}
      </p>
    </header>
  );
}

export interface CustomerAppointmentsViewProps {
  initialTab?: string;
}

export function CustomerAppointmentsView({
  initialTab = "all",
}: CustomerAppointmentsViewProps) {
  const router = useRouter();
  const state = useCustomerAppointments();
  const nowIso = useClockStore((now) => now.nowIso);
  const [tab, setTab] = useState<CustomerAppointmentTab>(() =>
    parseCustomerAppointmentTab(initialTab),
  );

  const selectTab = (nextTab: CustomerAppointmentTab) => {
    setTab(nextTab);
    const query = nextTab === "all" ? "" : `?tab=${nextTab}`;
    router.replace(`${routes.customer.appointments}${query}`, {
      scroll: false,
    });
  };

  return (
    <div className="space-y-6">
      <AppointmentsHeader />
      <Tabs
        value={tab}
        onValueChange={(value) => selectTab(parseCustomerAppointmentTab(value))}
      >
        <TabsList
          aria-label={messages.common.filters}
          className="w-full justify-start overflow-x-auto rounded-3xl sm:justify-center sm:rounded-full"
        >
          {CUSTOMER_APPOINTMENT_TABS.map((value) => (
            <TabsTrigger key={value} value={value} className="shrink-0">
              {tabLabels[value]}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value={tab} className="mt-5">
          {state.status === "loading" ? <LoadingSkeleton rows={3} /> : null}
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
              icon={<CalendarDays aria-hidden="true" className="size-6" />}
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
            <ReadyAppointments
              state={state.data}
              tab={tab}
              now={new Date(nowIso)}
            />
          ) : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReadyAppointments({
  state,
  tab,
  now,
}: {
  state: Extract<
    ReturnType<typeof useCustomerAppointments>,
    { status: "ready" }
  >["data"];
  tab: CustomerAppointmentTab;
  now: Date;
}) {
  const entries = filterCustomerAppointments(state.entries, tab, now);
  const showClaim = tab === "actionRequired" && state.pendingClaimCount > 0;
  const showApplication =
    tab === "actionRequired" && state.applicationDecision !== null;
  const application = state.applicationDecision;
  const hasItems = entries.length > 0 || showClaim || showApplication;

  return (
    <section aria-labelledby="appointments-results-title" className="space-y-4">
      <h2 id="appointments-results-title" className="sr-only">
        {tabLabels[tab]}
      </h2>
      {showClaim ? (
        <Card className="flex flex-wrap items-center gap-4 border-warning/20 bg-warning-soft/40">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-warning">
            <TicketCheck aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-text-strong">
              {messages.customer.pendingClaim}
            </h3>
            <p className="mt-1 text-xs leading-5 text-text-muted">
              {messages.customer.claimsAction}
            </p>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            withArrow={false}
            className="w-full sm:w-auto"
          >
            <Link href={routes.customer.claims}>
              {messages.nav.customerClaims}
            </Link>
          </Button>
        </Card>
      ) : null}
      {showApplication && application?.reviewedAt ? (
        <Card className="flex flex-wrap items-center gap-4 border-indigo-100 bg-indigo-50/60">
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-2xl bg-surface text-indigo-700">
            <Scissors aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-text-strong">
              {messages.customer.applicationDecision}
            </h3>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <ApplicationStatusBadge status={application.status} />
              <p className="text-xs leading-5 text-text-muted">
                {formatJalaliDate(application.reviewedAt.slice(0, 10))}
              </p>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            size="sm"
            withArrow={false}
            className="w-full sm:w-auto"
          >
            <Link href={routes.customer.applications}>
              {messages.nav.customerApplications}
            </Link>
          </Button>
        </Card>
      ) : null}
      {entries.length > 0 ? (
        <div className="grid min-w-0 gap-4 2xl:grid-cols-2">
          {entries.map((entry) => (
            <CustomerAppointmentCard
              key={entry.record.appointment.id}
              entry={entry}
              customerId={state.customer.id}
              actionKind={getRequiredAppointmentAction(entry, now)}
            />
          ))}
        </div>
      ) : null}
      {!hasItems ? (
        <EmptyState
          title={messages.customer.noTabAppointments}
          description={messages.customer.noTabAppointmentsDescription}
          icon={<CalendarDays aria-hidden="true" className="size-6" />}
        />
      ) : null}
    </section>
  );
}
