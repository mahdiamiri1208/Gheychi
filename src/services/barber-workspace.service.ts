import { err, ok, type Result } from "@/domain/result";
import {
  AppointmentStatus,
  type Appointment,
  type AppointmentInternalState,
  type Barber,
  type BlockedTime,
  type Service,
  type WeeklySchedule,
} from "@/domain/types";
import { isoInTehran, tehranDateTime } from "@/utils/time";
import { weekDayIndex } from "@/utils/jalali";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface BarberAppointmentEntry {
  appointment: Appointment;
  internalState: AppointmentInternalState | null;
}

export interface BarberWorkspaceData {
  barber: Barber;
  appointments: BarberAppointmentEntry[];
  services: Service[];
  schedules: WeeklySchedule[];
  blockedTimes: BlockedTime[];
}

export type BarberBookingOrigin = "CUSTOMER" | "MANUAL_GUEST" | "CLAIMED_GUEST";

export interface BarberAppointmentFilters {
  date?: string;
  status?: AppointmentStatus;
  name?: string;
  source?: BarberBookingOrigin;
}

export interface BarberDashboardData {
  today: string;
  todayAppointments: BarberAppointmentEntry[];
  upcomingAppointments: BarberAppointmentEntry[];
  nextAppointment: BarberAppointmentEntry | null;
  arrivedCount: number;
  completedCount: number;
  cancelledCount: number;
  noShowCount: number;
  delayedAppointments: BarberAppointmentEntry[];
  todaySchedule: WeeklySchedule | null;
}

export function bookingOrigin(
  entry: BarberAppointmentEntry,
): BarberBookingOrigin {
  if (entry.appointment.bookingSource === "CUSTOMER") return "CUSTOMER";
  return entry.internalState?.claimedGuest ? "CLAIMED_GUEST" : "MANUAL_GUEST";
}

export function appointmentPersonName(appointment: Appointment): string {
  return appointment.customerName ?? appointment.guestName ?? "";
}

export function sortBarberAppointments(
  entries: readonly BarberAppointmentEntry[],
): BarberAppointmentEntry[] {
  return [...entries].sort((first, second) => {
    const byDate = first.appointment.date.localeCompare(
      second.appointment.date,
    );
    return (
      byDate || first.appointment.time.localeCompare(second.appointment.time)
    );
  });
}

export function filterBarberAppointments(
  entries: readonly BarberAppointmentEntry[],
  filters: BarberAppointmentFilters,
): BarberAppointmentEntry[] {
  const name = filters.name?.trim().toLocaleLowerCase("fa-IR");
  return sortBarberAppointments(entries).filter((entry) => {
    const appointment = entry.appointment;
    return (
      (!filters.date || appointment.date === filters.date) &&
      (!filters.status || appointment.status === filters.status) &&
      (!name ||
        appointmentPersonName(appointment)
          .toLocaleLowerCase("fa-IR")
          .includes(name)) &&
      (!filters.source || bookingOrigin(entry) === filters.source)
    );
  });
}

export function buildBarberDashboard(
  data: Pick<BarberWorkspaceData, "appointments" | "schedules">,
  now: Date,
): BarberDashboardData {
  const today = isoInTehran(now).slice(0, 10);
  const nowAt = now.getTime();
  const active = data.appointments.filter(
    (entry) =>
      entry.appointment.status === AppointmentStatus.BOOKED ||
      entry.appointment.status === AppointmentStatus.ARRIVED,
  );
  const upcomingAppointments = sortBarberAppointments(
    active.filter(
      (entry) =>
        tehranDateTime(
          entry.appointment.date,
          entry.appointment.time,
        ).getTime() >= nowAt,
    ),
  );
  const todayAppointments = sortBarberAppointments(
    data.appointments.filter((entry) => entry.appointment.date === today),
  );

  return {
    today,
    todayAppointments,
    upcomingAppointments,
    nextAppointment: upcomingAppointments[0] ?? null,
    arrivedCount: data.appointments.filter(
      (entry) => entry.appointment.status === AppointmentStatus.ARRIVED,
    ).length,
    completedCount: data.appointments.filter(
      (entry) => entry.appointment.status === AppointmentStatus.COMPLETED,
    ).length,
    cancelledCount: data.appointments.filter(
      (entry) => entry.appointment.status === AppointmentStatus.CANCELLED,
    ).length,
    noShowCount: data.appointments.filter(
      (entry) => entry.appointment.status === AppointmentStatus.NO_SHOW,
    ).length,
    delayedAppointments: active
      .filter((entry) => entry.appointment.delayMinutes > 0)
      .sort(
        (first, second) =>
          second.appointment.delayMinutes - first.appointment.delayMinutes,
      ),
    todaySchedule:
      data.schedules.find(
        (schedule) => schedule.active && schedule.day === weekDayIndex(today),
      ) ?? null,
  };
}

export class BarberWorkspaceService {
  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {}

  snapshot(userId: string): Result<BarberWorkspaceData> {
    const barber = this.repositories.barbers.getByUserId(userId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const appointments = this.repositories.appointments.listByBarberId(
      barber.value.id,
    );
    if (!appointments.ok) return appointments;
    const internalStates = this.repositories.appointments.listInternalStates();
    if (!internalStates.ok) return internalStates;
    const services = this.repositories.services.listByBarberId(barber.value.id);
    if (!services.ok) return services;
    const schedules = this.repositories.schedules.listByBarberId(
      barber.value.id,
    );
    if (!schedules.ok) return schedules;
    const blockedTimes = this.repositories.blockedTimes.listByBarberId(
      barber.value.id,
    );
    if (!blockedTimes.ok) return blockedTimes;

    const states = new Map(
      internalStates.value.map((state) => [state.appointmentId, state]),
    );
    return ok({
      barber: barber.value,
      appointments: sortBarberAppointments(
        appointments.value.map((appointment) => ({
          appointment,
          internalState: states.get(appointment.id) ?? null,
        })),
      ),
      services: services.value,
      schedules: schedules.value,
      blockedTimes: blockedTimes.value,
    });
  }

  dashboard(userId: string): Result<BarberDashboardData & { barber: Barber }> {
    const snapshot = this.snapshot(userId);
    if (!snapshot.ok) return snapshot;
    return ok({
      barber: snapshot.value.barber,
      ...buildBarberDashboard(snapshot.value, this.now()),
    });
  }
}
