import Link from "next/link";
import { ArrowLeft, CalendarCheck2, Scissors, UserRound } from "lucide-react";
import { TodayHours } from "@/components/shared/TodayHours";
import { BarberCard } from "@/components/shared/cards/BarberAndServiceCards";
import { Button } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { formatNumber } from "@/utils/persian";
import type { PublicBarberCardData } from "./types";

const stepIcons = [
  UserRound,
  Scissors,
  CalendarCheck2,
  CalendarCheck2,
  Scissors,
] as const;

export function BarberMotif({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 300"
      fill="none"
      className={className ?? "h-auto w-full"}
    >
      <circle cx="222" cy="104" r="82" fill="white" fillOpacity=".05" />
      <circle cx="70" cy="238" r="70" fill="white" fillOpacity=".04" />
      <path
        d="M84 242c18-74 54-119 105-136"
        stroke="#A9ABEA"
        strokeOpacity=".24"
        strokeWidth="2"
        strokeDasharray="7 10"
      />
      <g
        transform="translate(35 30) rotate(-8 120 120)"
        stroke="#C9CBF5"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="64" cy="67" r="27" />
        <circle cx="161" cy="67" r="27" />
        <path d="m83 86 77 107M142 86 65 193" />
        <circle cx="122" cy="143" r="8" fill="#E8795A" stroke="none" />
      </g>
      <g
        transform="translate(177 176) rotate(12 60 60)"
        stroke="#E4E5FA"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 41h91v20c0 35-22 58-45 58S17 96 17 61V41Z" />
        <path d="M27 14h71M36 14v27M50 14v27M64 14v27M78 14v27M91 14v27" />
      </g>
    </svg>
  );
}

export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works-title"
      className="container-page py-14 sm:py-20"
    >
      <div className="max-w-2xl space-y-3">
        <h2 id="how-it-works-title" className="text-2xl font-bold sm:text-3xl">
          {messages.public.howTitle}
        </h2>
        <p className="text-sm leading-7 text-text-muted sm:text-base">
          {messages.public.howDescription}
        </p>
      </div>
      <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {messages.public.steps.map((step, index) => {
          const Icon = stepIcons[index];
          return (
            <li key={step.title} className="surface-card flex gap-4 p-5">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div className="min-w-0">
                <span className="text-xs font-bold text-indigo-600">
                  {formatNumber(index + 1)}
                </span>
                <h3 className="mt-1 text-sm font-bold leading-6">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-6 text-text-muted">
                  {step.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function BarberPromoBanner() {
  return (
    <section className="container-page pb-16 sm:pb-24">
      <div className="relative overflow-hidden rounded-3xl bg-indigo-900 p-6 text-white shadow-soft sm:p-10">
        <div
          aria-hidden="true"
          className="absolute -start-16 -top-24 size-72 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="absolute -end-10 bottom-0 hidden opacity-25 sm:block"
        >
          <BarberMotif className="w-56" />
        </div>
        <div className="relative max-w-xl space-y-3">
          <p className="text-xs font-semibold text-indigo-200">
            {messages.public.barberBannerEyebrow}
          </p>
          <h2 className="text-2xl font-bold leading-9 text-white">
            {messages.public.barberBannerTitle}
          </h2>
          <p className="text-sm leading-7 text-indigo-100">
            {messages.public.barberBannerDescription}
          </p>
          <Button
            asChild
            variant="secondary"
            className="mt-4 bg-white text-indigo-900 hover:bg-indigo-100"
          >
            <Link href={routes.customer.becomeABarber}>
              {messages.public.barberBannerCta}
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}

export function LandingBarberPreview({
  data,
  hoursLabel,
}: {
  data: PublicBarberCardData;
  hoursLabel: string;
}) {
  return (
    <BarberCard
      barber={data.barber}
      services={data.services}
      hoursNode={
        <TodayHours
          barberId={data.barber.id}
          initialSchedule={data.schedule}
          initialLabel={hoursLabel}
        />
      }
    />
  );
}

export function PrimaryCta() {
  return (
    <Button
      asChild
      size="lg"
      fullWidth
      className="justify-between bg-white pe-2 text-indigo-950 hover:bg-indigo-100 sm:w-auto sm:min-w-64"
    >
      <Link href={routes.barbers}>
        <span>{messages.public.primaryCta}</span>
        <span
          aria-hidden="true"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-900 text-white"
        >
          <ArrowLeft className="size-4" />
        </span>
      </Link>
    </Button>
  );
}
