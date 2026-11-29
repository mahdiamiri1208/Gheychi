import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Scissors } from "lucide-react";
import { TodayHours } from "@/components/shared/TodayHours";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createSeedRepository } from "@/repositories/public-seed";
import { todayHoursLabel } from "@/utils/schedule";
import { isoInTehran } from "@/utils/time";
import { BookingIsland } from "@/features/discovery/BookingIsland";
import { PersistedPublicBarberProfile } from "@/features/discovery/PersistedPublicBarberProfile";
import { PublicBarberCard } from "@/features/discovery/PublicBarberCard";
import { JsonLd } from "../../../JsonLd";
import { createNoindexMetadata, createPublicMetadata } from "../../../seo";
import { createBarberStructuredData } from "../../structured-data";

export const revalidate = 3600;
export const dynamicParams = true;

interface BarberPageProps {
  params: Promise<{ barberId: string }>;
}

export function generateStaticParams(): { barberId: string }[] {
  return createSeedRepository()
    .listBarbers()
    .map((barber) => ({ barberId: barber.id }));
}

export async function generateMetadata({
  params,
}: BarberPageProps): Promise<Metadata> {
  const { barberId } = await params;
  const barber = createSeedRepository().getBarberById(barberId);

  if (!barber) {
    return createNoindexMetadata({
      title: messages.common.notFound,
      description: messages.common.notFoundDescription,
    });
  }

  return createPublicMetadata({
    title: messages.routes.barber.titleTemplate.replace("{name}", barber.name),
    description: messages.routes.barber.description,
    path: routes.barberProfile(barber.id),
  });
}

export default async function PublicBarberPage({ params }: BarberPageProps) {
  const { barberId } = await params;
  const repository = createSeedRepository();
  const barber = repository.getBarberById(barberId);

  if (!barber) {
    return (
      <div className="container-page py-10">
        <PersistedPublicBarberProfile barberId={barberId} />
      </div>
    );
  }

  const schedule = repository.listSchedules(barberId);
  const services = repository.listServices(barberId);
  const now = new Date();
  const hoursLabel = todayHoursLabel(schedule, now);
  const initialToday = isoInTehran(now).slice(0, 10);
  const relatedBarbers = repository
    .listBarbers()
    .filter((candidate) => candidate.id !== barber.id);

  return (
    <div className="container-page space-y-10 py-8 pb-28 sm:py-12 md:pb-12">
      <JsonLd data={createBarberStructuredData(barber)} />
      <nav
        aria-label={messages.public.breadcrumbNavigation}
        className="flex min-h-11 items-center text-xs text-text-muted"
      >
        <Link
          href={routes.barbers}
          className="inline-flex items-center gap-1 hover:text-indigo-700"
        >
          <ArrowRight aria-hidden="true" className="size-4" />
          {messages.nav.barbers}
        </Link>
      </nav>

      <header className="surface-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
        <div
          aria-hidden="true"
          className="inline-flex size-20 shrink-0 items-center justify-center rounded-3xl bg-indigo-100 text-2xl font-bold text-indigo-900"
        >
          {barber.name
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => part[0])
            .join(" ")}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex items-center gap-2 text-peach-700">
            <Scissors aria-hidden="true" className="size-5" />
            <span className="text-xs font-semibold text-indigo-700">
              {messages.nav.barber}
            </span>
          </div>
          <h1 className="break-words text-2xl font-bold sm:text-3xl">
            {barber.name}
          </h1>
          <TodayHours
            barberId={barber.id}
            initialSchedule={schedule}
            initialLabel={hoursLabel}
          />
          <p className="max-w-2xl text-sm leading-7 text-text-muted">
            {messages.routes.barber.description}
          </p>
        </div>
      </header>

      <BookingIsland
        barberId={barber.id}
        services={services}
        initialToday={initialToday}
      />

      {relatedBarbers.length ? (
        <section aria-labelledby="other-barbers-title" className="space-y-4">
          <h2 id="other-barbers-title" className="text-xl font-bold">
            {messages.public.previewTitle}
          </h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedBarbers.map((candidate) => {
              const candidateSchedule = repository.listSchedules(candidate.id);
              const candidateHoursLabel = todayHoursLabel(
                candidateSchedule,
                now,
              );
              return (
                <li key={candidate.id}>
                  <PublicBarberCard
                    data={{
                      barber: candidate,
                      schedule: candidateSchedule,
                      services: repository.listServices(candidate.id),
                      initialHoursLabel: candidateHoursLabel,
                    }}
                    initialHoursLabel={candidateHoursLabel}
                  />
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
