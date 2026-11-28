import { ArrowLeft, Check, Clock3, Scissors } from "lucide-react";
import Link from "next/link";
import type { Barber, Service } from "@/domain/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { cn } from "@/utils/cn";
import { formatDuration, formatPrice, toPersianDigits } from "@/utils/persian";

export interface BarberCardProps {
  barber: Pick<Barber, "id" | "name"> &
    Partial<Pick<Barber, "workStartTime" | "workEndTime">>;
  hoursLabel?: string;
  services?: readonly Pick<Service, "id" | "name">[];
  onViewProfile?: () => void;
  onBook?: () => void;
  href?: string;
  className?: string;
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join(" ");
}

export function BarberCard({
  barber,
  hoursLabel,
  services = [],
  onViewProfile,
  onBook,
  href,
  className,
}: BarberCardProps) {
  const defaultHours =
    barber.workStartTime && barber.workEndTime
      ? `${toPersianDigits(barber.workStartTime)} ${messages.components.time.to} ${toPersianDigits(barber.workEndTime)}`
      : undefined;

  return (
    <Card
      className={cn(
        "flex h-full flex-col transition-shadow hover:shadow-soft",
        className,
      )}
    >
      <CardHeader className="flex flex-row items-start gap-4 space-y-0">
        <div
          aria-hidden="true"
          className="inline-flex size-14 shrink-0 items-center justify-center rounded-3xl bg-indigo-100 text-base font-bold text-indigo-900"
        >
          {initials(barber.name)}
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle className="truncate text-lg">{barber.name}</CardTitle>
          {(hoursLabel ?? defaultHours) ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs leading-5 text-text-muted">
              <Clock3 aria-hidden="true" className="size-4 shrink-0" />
              <span>{hoursLabel ?? defaultHours}</span>
            </p>
          ) : null}
        </div>
        <Scissors
          aria-hidden="true"
          className="size-5 shrink-0 text-peach-500"
        />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-text-muted">
            {messages.components.cards.services}
          </p>
          {services.length ? (
            <div className="flex flex-wrap gap-2">
              {services.slice(0, 3).map((service) => (
                <Badge key={service.id} variant="neutral">
                  {service.name}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-text-muted">
              {messages.components.cards.noServices}
            </p>
          )}
        </div>
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {onViewProfile ? (
            <Button
              type="button"
              variant="outline"
              withArrow={false}
              onClick={onViewProfile}
            >
              {messages.components.cards.viewProfile}
            </Button>
          ) : (
            <Button asChild variant="outline" withArrow={false}>
              <Link href={href ?? `/barbers/${barber.id}`}>
                {messages.components.cards.viewProfile}
              </Link>
            </Button>
          )}
          {onBook ? (
            <Button type="button" onClick={onBook}>
              {messages.components.cards.bookNow}
            </Button>
          ) : (
            <Button asChild>
              <Link href={routes.customer.book(barber.id)}>
                {messages.components.cards.bookNow}
              </Link>
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export interface ServiceCardProps {
  service: Pick<Service, "id" | "name" | "durationMinutes" | "price">;
  selected?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
  href?: string;
  className?: string;
}

export function ServiceCard({
  service,
  selected,
  disabled,
  onSelect,
  href,
  className,
}: ServiceCardProps) {
  return (
    <Card
      className={cn(
        "flex items-center gap-4 transition-colors",
        selected && "border-indigo-600 bg-indigo-50 ring-2 ring-ring/15",
        className,
      )}
    >
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-bold text-text-strong">{service.name}</h3>
          {selected ? (
            <Badge variant="brand">{messages.common.selected}</Badge>
          ) : null}
        </div>
        <p className="mt-2 text-xs leading-5 text-text-muted">
          {formatDuration(service.durationMinutes)} ·{" "}
          {formatPrice(service.price)}
        </p>
      </div>
      {onSelect ? (
        <Button
          type="button"
          size="icon"
          variant={selected ? "primary" : "soft"}
          aria-label={`${messages.components.actions.select} ${service.name}`}
          aria-pressed={selected}
          disabled={disabled}
          onClick={onSelect}
          withArrow={false}
        >
          {selected ? (
            <Check aria-hidden="true" className="size-5" />
          ) : (
            <ArrowLeft aria-hidden="true" className="size-5" />
          )}
        </Button>
      ) : href ? (
        <Button
          asChild
          size="icon"
          variant="soft"
          aria-label={`${messages.components.actions.select} ${service.name}`}
          withArrow={false}
        >
          <Link href={href}>
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
        </Button>
      ) : (
        <span
          aria-hidden="true"
          className="inline-flex size-11 items-center justify-center rounded-full bg-peach-100 text-indigo-950"
        >
          <ArrowLeft className="size-5" />
        </span>
      )}
    </Card>
  );
}
