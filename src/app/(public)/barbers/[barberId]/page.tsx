import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createSeedRepository } from "@/repositories/public-seed";
import { JsonLd } from "../../../JsonLd";
import { createNoindexMetadata, createPublicMetadata } from "../../../seo";
import { createBarberStructuredData } from "../../structured-data";

export const revalidate = 3600;
export const dynamicParams = false;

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
    title: `${barber.name} | ${messages.routes.barber.title}`,
    description: messages.routes.barber.description,
    path: routes.barberProfile(barber.id),
  });
}

export default async function PublicBarberPage({ params }: BarberPageProps) {
  const { barberId } = await params;
  const barber = createSeedRepository().getBarberById(barberId);

  if (!barber) notFound();

  return (
    <div className="container-page py-10 sm:py-14">
      <JsonLd data={createBarberStructuredData(barber)} />
      <RoutePlaceholder
        title={barber.name}
        description={messages.routes.barber.description}
      />
    </div>
  );
}
