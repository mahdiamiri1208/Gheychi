import type { Metadata } from "next";
import { Suspense } from "react";
import { messages } from "@/messages/fa";
import { routes } from "@/config/routes";
import { createSeedRepository } from "@/repositories/public-seed";
import { todayHoursLabel } from "@/utils/schedule";
import { createPublicMetadata } from "../../seo";
import { BarberDiscovery } from "@/features/discovery/BarberDiscovery";
import { LoadingSkeleton } from "@/components/shared/states/StateViews";
import type { PublicBarberCardData } from "@/features/discovery/types";

export const revalidate = 3600;

interface BarbersPageProps {
  searchParams: Promise<{ q?: string | string[] }>;
}

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: messages.routes.barbers.title,
    description: messages.routes.barbers.description,
    path: routes.barbers,
  });
}

export default async function BarbersPage({ searchParams }: BarbersPageProps) {
  const params = await searchParams;
  const initialQuery = typeof params.q === "string" ? params.q : "";
  const repository = createSeedRepository();
  const now = new Date();
  const barbers: PublicBarberCardData[] = repository
    .listBarbers()
    .map((barber) => {
      const schedule = repository.listSchedules(barber.id);
      return {
        barber,
        schedule,
        services: repository.listServices(barber.id),
        initialHoursLabel: todayHoursLabel(schedule, now),
      };
    });

  return (
    <div className="container-page space-y-8 py-10 sm:py-14">
      <header className="max-w-2xl space-y-3">
        <h1 className="text-3xl font-bold">{messages.public.discoveryTitle}</h1>
        <p className="text-sm leading-7 text-text-muted sm:text-base">
          {messages.public.discoveryDescription}
        </p>
      </header>
      <Suspense fallback={<LoadingSkeleton variant="card" rows={3} />}>
        <BarberDiscovery
          key={initialQuery}
          barbers={barbers}
          initialQuery={initialQuery}
        />
      </Suspense>
    </div>
  );
}
