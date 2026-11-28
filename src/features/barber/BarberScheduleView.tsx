"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Copy, Save } from "lucide-react";
import { UnsavedChangesDialog } from "@/components/shared/dialogs/UnsavedChangesDialog";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Checkbox } from "@/components/ui/Checkbox";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { notify } from "@/components/ui/Toast";
import { routes } from "@/config/routes";
import { messages } from "@/messages/fa";
import { services } from "@/services/client";
import { validateWeeklySchedule } from "@/domain/policies";
import { WEEK_DAYS, type WeekDay, type WeeklySchedule } from "@/domain/types";
import { formatJalaliDate, weekDayLabel } from "@/utils/jalali";
import { toPersianDigits } from "@/utils/persian";
import { BarberPageHeader } from "./BarberAppointmentBits";
import { useBarberWorkspace } from "./BarberWorkspaceProvider";

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const minutes = index * 30;
  return {
    value: `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
    label: toPersianDigits(
      `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
    ),
  };
});

export function BarberScheduleView() {
  const router = useRouter();
  const { data, refresh } = useBarberWorkspace();
  const sortedSchedules = useMemo(
    () => [...data.schedules].sort((first, second) => first.day - second.day),
    [data.schedules],
  );
  const [schedules, setSchedules] = useState<WeeklySchedule[]>(sortedSchedules);
  const [copySource, setCopySource] = useState<WeekDay>(WEEK_DAYS[0]);
  const [copyTargets, setCopyTargets] = useState<WeekDay[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const copy = messages.barber.schedule;
  const dirty = JSON.stringify(schedules) !== JSON.stringify(sortedSchedules);

  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const click = (event: MouseEvent) => {
      const target =
        event.target instanceof Element
          ? event.target.closest("a[href]")
          : null;
      if (!target || !(target instanceof HTMLAnchorElement)) return;
      const url = new URL(target.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      event.preventDefault();
      setPendingHref(`${url.pathname}${url.search}`);
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", click, true);
    };
  }, [dirty]);

  const invalidDay = (() => {
    for (const schedule of schedules) {
      const result = validateWeeklySchedule(schedule, []);
      if (!result.ok) return { day: schedule.day, error: result.error };
    }
    return null;
  })();

  const conflicts = (() => {
    if (invalidDay) return [];
    const result = services.schedules.findConflicts({
      barberId: data.barber.id,
      schedules,
    });
    return result.ok ? result.value : [];
  })();

  const updateDay = (day: WeekDay, patch: Partial<WeeklySchedule>) => {
    setSchedules((current) =>
      current.map((schedule) =>
        schedule.day === day ? { ...schedule, ...patch } : schedule,
      ),
    );
    setError(null);
  };

  const copyDay = () => {
    const source = schedules.find((schedule) => schedule.day === copySource);
    if (!source || copyTargets.length === 0) return;
    setSchedules((current) =>
      current.map((schedule) =>
        copyTargets.includes(schedule.day)
          ? {
              ...schedule,
              startTime: source.startTime,
              endTime: source.endTime,
              active: source.active,
            }
          : schedule,
      ),
    );
    setCopyTargets([]);
    notify({ title: copy.copied });
  };

  const save = () => {
    if (pending || invalidDay || !dirty) return;
    setPending(true);
    setError(null);
    const result = services.schedules.replace({
      barberId: data.barber.id,
      schedules,
    });
    setPending(false);
    if (!result.ok) {
      setError(messages.errors[result.error]);
      return;
    }
    notify({ title: copy.saved });
    setSchedules([...result.value]);
    refresh();
  };

  return (
    <div className="space-y-6">
      <BarberPageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button
            type="button"
            loading={pending}
            withArrow={false}
            disabled={!dirty || Boolean(invalidDay)}
            onClick={save}
          >
            <Save aria-hidden="true" className="size-4" />
            {copy.save}
          </Button>
        }
      />

      {dirty ? (
        <p className="rounded-2xl bg-warning-soft p-3 text-sm font-semibold text-warning">
          {copy.unsaved}
        </p>
      ) : null}
      {invalidDay ? (
        <p
          role="alert"
          className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
        >
          {weekDayLabel(invalidDay.day)}: {messages.errors[invalidDay.error]}
        </p>
      ) : null}
      {error ? (
        <p
          role="alert"
          className="rounded-2xl bg-danger-soft p-3 text-sm font-medium text-danger"
        >
          {error}
        </p>
      ) : null}

      <Card className="space-y-4">
        <div className="flex items-center gap-3">
          <Copy aria-hidden="true" className="size-5 text-indigo-600" />
          <h2 className="text-base font-bold">{copy.copy}</h2>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(12rem,1fr)_minmax(0,2fr)_auto] lg:items-end">
          <Select
            label={copy.copyFrom}
            value={String(copySource)}
            onValueChange={(value) => setCopySource(Number(value) as WeekDay)}
            options={WEEK_DAYS.map((day) => ({
              value: String(day),
              label: weekDayLabel(day),
            }))}
          />
          <fieldset className="space-y-2">
            <legend className="mb-2 block text-sm font-semibold text-text-strong">
              {copy.copyTo}
            </legend>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {WEEK_DAYS.filter((day) => day !== copySource).map((day) => (
                <Checkbox
                  key={day}
                  checked={copyTargets.includes(day)}
                  label={weekDayLabel(day)}
                  onCheckedChange={(checked) =>
                    setCopyTargets((current) =>
                      checked === true
                        ? [...current, day]
                        : current.filter((target) => target !== day),
                    )
                  }
                />
              ))}
            </div>
          </fieldset>
          <Button
            type="button"
            variant="outline"
            withArrow={false}
            disabled={copyTargets.length === 0}
            onClick={copyDay}
          >
            {copy.applyCopy}
          </Button>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {schedules.map((schedule) => (
          <Card key={schedule.day} className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">
                {weekDayLabel(schedule.day)}
              </h2>
              <Switch
                checked={schedule.active}
                label={schedule.active ? copy.active : copy.inactive}
                onCheckedChange={(active) =>
                  updateDay(schedule.day, { active })
                }
              />
            </div>
            {schedule.active ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label={copy.start}
                  value={schedule.startTime}
                  options={timeOptions}
                  onValueChange={(startTime) =>
                    updateDay(schedule.day, { startTime })
                  }
                />
                <Select
                  label={copy.end}
                  value={schedule.endTime}
                  options={timeOptions}
                  onValueChange={(endTime) =>
                    updateDay(schedule.day, { endTime })
                  }
                />
              </div>
            ) : (
              <p className="rounded-2xl bg-indigo-50 p-3 text-sm text-text-muted">
                {copy.inactive}
              </p>
            )}
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex items-start gap-3">
          <AlertTriangle
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-warning"
          />
          <div className="space-y-2">
            <h2 className="text-base font-bold">{copy.conflictsTitle}</h2>
            <p className="text-sm leading-6 text-text-muted">
              {copy.conflictsDescription}
            </p>
          </div>
        </div>
        {conflicts.length ? (
          <ul className="mt-4 space-y-2">
            {conflicts.map((appointment) => (
              <li key={appointment.id}>
                <Link
                  href={routes.barber.appointment(appointment.id)}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-warning-soft p-3 text-sm text-warning hover:brightness-95"
                >
                  <span className="font-bold">
                    {appointment.customerName ?? appointment.guestName}
                  </span>
                  <span>
                    {formatJalaliDate(appointment.date)} ·{" "}
                    <span dir="ltr">
                      {toPersianDigits(appointment.time)} تا{" "}
                      {toPersianDigits(appointment.endTime)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl bg-success-soft p-3 text-sm text-success">
            {copy.noConflicts}
          </p>
        )}
      </Card>

      <UnsavedChangesDialog
        open={pendingHref !== null}
        onOpenChange={(open) => !open && setPendingHref(null)}
        onLeave={() => {
          if (!pendingHref) return;
          router.push(pendingHref);
        }}
      />
    </div>
  );
}
