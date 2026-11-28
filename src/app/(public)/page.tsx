import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { messages } from "@/messages/fa";
import { routes } from "@/config/routes";
import { createSeedRepository } from "@/repositories/public-seed";
import { todayHoursLabel } from "@/utils/schedule";
import { JsonLd } from "../JsonLd";
import { createPublicMetadata } from "../seo";
import { createHomeStructuredData } from "./structured-data";
import {
  BarberMotif,
  BarberPromoBanner,
  HowItWorks,
  LandingBarberPreview,
  PrimaryCta,
} from "@/features/discovery/LandingSections";
import type { PublicBarberCardData } from "@/features/discovery/types";

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return createPublicMetadata({
    title: messages.routes.home.title,
    description: messages.routes.home.description,
    path: routes.home,
  });
}

export default function HomePage() {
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
    <>
      <JsonLd data={createHomeStructuredData()} />
      <section className="relative overflow-hidden bg-indigo-950 text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-bl from-indigo-800/25 via-transparent to-transparent"
        />
        <div className="container-page relative grid min-h-[31rem] items-center gap-6 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr]">
          <div className="max-w-2xl space-y-6">
            <p className="inline-flex rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-indigo-100">
              {messages.public.heroEyebrow}
            </p>
            <h1 className="text-balance text-4xl font-black leading-[1.35] text-white sm:text-5xl sm:leading-[1.3] lg:text-6xl">
              {messages.public.heroTitle}
            </h1>
            <p className="max-w-xl text-sm leading-8 text-indigo-100 sm:text-base">
              {messages.public.heroDescription}
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <PrimaryCta />
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="border border-white/15 text-white hover:bg-white/10 hover:text-white"
              >
                <Link href={routes.customer.becomeABarber}>
                  {messages.public.secondaryCta}
                </Link>
              </Button>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm lg:max-w-md">
            <BarberMotif />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="barbers-preview-title"
        className="container-page py-14 sm:py-20"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2
              id="barbers-preview-title"
              className="text-2xl font-bold sm:text-3xl"
            >
              {messages.public.previewTitle}
            </h2>
            <p className="text-sm leading-7 text-text-muted">
              {messages.public.previewDescription}
            </p>
          </div>
          <Button asChild variant="outline" withArrow={false}>
            <Link href={routes.barbers}>{messages.common.findBarber}</Link>
          </Button>
        </div>
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {barbers.map((data) => (
            <LandingBarberPreview
              key={data.barber.id}
              data={data}
              hoursLabel={data.initialHoursLabel}
            />
          ))}
        </div>
        <Link
          href={routes.barbers}
          className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-indigo-700 hover:text-indigo-900"
        >
          {messages.common.findBarber}
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
      </section>

      <section className="bg-surface-soft py-14 sm:py-20">
        <HowItWorks />
      </section>
      <BarberPromoBanner />
    </>
  );
}
