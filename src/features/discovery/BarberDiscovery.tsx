"use client";

import { SearchX } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BarberCard } from "@/components/shared/cards/BarberAndServiceCards";
import {
  EmptyState,
  LoadingSkeleton,
} from "@/components/shared/states/StateViews";
import { Button } from "@/components/ui/Button";
import { SearchInput } from "@/components/shared/forms/SearchInput";
import { TodayHours } from "@/components/shared/TodayHours";
import { messages } from "@/messages/fa";
import { routes } from "@/config/routes";
import { buildPublicBarberCatalog } from "@/services/barber.service";
import { useClockStore } from "@/store/clock";
import { useDemoDatabaseStore } from "@/store/database";
import { useHydrated } from "@/hooks/useHydrated";
import { normalizeSearch, todayHoursLabel } from "@/utils/schedule";
import { formatNumber } from "@/utils/persian";
import { DiscoveryFilterButton } from "./DiscoveryFilterButton";
import type { PublicBarberCardData } from "./types";

export interface BarberDiscoveryProps {
  barbers: readonly PublicBarberCardData[];
  initialQuery: string;
}

export function BarberDiscovery({
  barbers,
  initialQuery,
}: BarberDiscoveryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();
  const hydrated = useHydrated();
  const database = useDemoDatabaseStore((state) => state.database);
  const nowIso = useClockStore((state) => state.nowIso);
  const catalog = useMemo<readonly PublicBarberCardData[]>(() => {
    if (!hydrated) return barbers;
    const now = new Date(nowIso);
    return buildPublicBarberCatalog(database).map((entry) => ({
      ...entry,
      initialHoursLabel: todayHoursLabel(entry.schedule, now),
    }));
  }, [barbers, database, hydrated, nowIso]);

  const filteredBarbers = catalog.filter(({ barber }) =>
    normalizeSearch(barber.name).includes(normalizeSearch(query)),
  );

  function updateUrl(value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value.trim()) params.set("q", value.trim());
    else params.delete("q");
    const next = params.toString();
    startTransition(() => {
      router.replace(next ? `${routes.barbers}?${next}` : routes.barbers, {
        scroll: false,
      });
    });
  }

  return (
    <div className="space-y-5">
      <SearchInput
        value={query}
        onChange={setQuery}
        onSearch={updateUrl}
        placeholder={messages.public.discoverySearchPlaceholder}
        label={messages.public.discoverySearchPlaceholder}
        filterButton={<DiscoveryFilterButton />}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-text-muted">
        <p aria-live="polite">
          {messages.public.resultCount}: {formatNumber(filteredBarbers.length)}
        </p>
        {query.trim() ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setQuery("");
              updateUrl("");
            }}
            withArrow={false}
          >
            {messages.common.reset}
          </Button>
        ) : null}
      </div>
      <h2 className="sr-only">{messages.public.previewTitle}</h2>
      {isPending ? (
        <LoadingSkeleton variant="card" rows={3} />
      ) : filteredBarbers.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBarbers.map((data) => (
            <li key={data.barber.id}>
              <BarberCard
                barber={data.barber}
                services={data.services}
                hoursNode={
                  <TodayHours
                    barberId={data.barber.id}
                    initialSchedule={data.schedule}
                    initialLabel={data.initialHoursLabel}
                  />
                }
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title={messages.empty.noBarbers}
          description={messages.empty.noBarbersDescription}
          icon={<SearchX aria-hidden="true" className="size-6" />}
          action={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setQuery("");
                updateUrl("");
              }}
              withArrow={false}
            >
              {messages.common.reset}
            </Button>
          }
        />
      )}
    </div>
  );
}
