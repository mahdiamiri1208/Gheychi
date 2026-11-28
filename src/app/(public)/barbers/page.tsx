import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/shared";
import { RoutePlaceholder } from "@/components/shared/RoutePlaceholder";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { createSeedRepository } from "@/repositories/public-seed";
import { createPublicMetadata } from "../../seo";

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: messages.routes.barbers.title,
    description: messages.routes.barbers.description,
    path: routes.barbers,
  });
}

export default function BarbersPage() {
  const barbers = createSeedRepository().listBarbers();

  return (
    <div className="container-page space-y-8 py-10 sm:py-14">
      <RoutePlaceholder
        title={messages.nav.barbers}
        description={messages.routes.barbers.description}
      />
      <section aria-labelledby="public-barbers-title" className="space-y-4">
        <h2 id="public-barbers-title" className="text-xl font-bold">
          {messages.nav.barbers}
        </h2>
        {barbers.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {barbers.map((barber) => (
              <li key={barber.id}>
                <Link
                  href={routes.barberProfile(barber.id)}
                  className="surface-card flex min-h-24 items-center px-5 py-4 font-bold text-text-strong transition-colors hover:border-indigo-300"
                >
                  {barber.name}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title={messages.empty.noBarbers}
            description={messages.empty.noBarbersDescription}
          />
        )}
      </section>
    </div>
  );
}
