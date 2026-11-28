import { validateService } from "@/domain/policies";
import { err, type Result } from "@/domain/result";
import {
  AppointmentStatus,
  BookingSource,
  ConfirmationStatus,
  Role,
  type Appointment,
  type Barber,
  type Service,
} from "@/domain/types";
import { addMinutesToTime } from "@/utils/time";
import { normalizePhone } from "@/utils/phone";
import {
  createAppointmentInternalState,
  loadAppointment,
  type AppointmentRecord,
} from "./appointment-state";
import { AvailabilityService } from "./availability.service";
import type {
  ServiceClock,
  ServiceRepositoryBundle,
} from "./repository-bundle";

export interface BookCustomerAppointmentInput {
  id: string;
  barberId: string;
  serviceId: string;
  customerId: string;
  date: string;
  time: string;
}

export interface BookGuestAppointmentInput {
  id: string;
  barberId: string;
  barberUserId: string;
  serviceId: string;
  guestName: string;
  guestPhone: string | null;
  date: string;
  time: string;
}

interface BookingContext {
  barber: Barber;
  service: Service;
}

export class AppointmentService {
  private readonly availability: AvailabilityService;

  constructor(
    private readonly repositories: ServiceRepositoryBundle,
    private readonly now: ServiceClock,
  ) {
    this.availability = new AvailabilityService(repositories, now);
  }

  list(): Result<Appointment[]> {
    return this.repositories.appointments.list();
  }

  getById(
    appointmentId: string,
    barberId?: string,
  ): Result<Appointment | null> {
    return this.repositories.appointments.getById(appointmentId, barberId);
  }

  getWithState(
    appointmentId: string,
    barberId?: string,
  ): Result<AppointmentRecord> {
    return loadAppointment(this.repositories, appointmentId, barberId);
  }

  listByCustomerId(customerId: string): Result<Appointment[]> {
    return this.repositories.appointments.listByCustomerId(customerId);
  }

  listByBarberId(barberId: string): Result<Appointment[]> {
    return this.repositories.appointments.listByBarberId(barberId);
  }

  bookCustomer(input: BookCustomerAppointmentInput): Result<Appointment> {
    if (!input.id) return err("INVALID_INPUT");
    const context = this.loadBookingContext(input.barberId, input.serviceId);
    if (!context.ok) return context;

    const customerResult = this.repositories.customers.getById(
      input.customerId,
    );
    if (!customerResult.ok) return customerResult;
    if (!customerResult.value) return err("NOT_FOUND");
    const customer = customerResult.value;

    const userResult = this.repositories.auth.findById(customer.userId);
    if (!userResult.ok) return userResult;
    if (!userResult.value) return err("NOT_FOUND");
    if (!userResult.value.phoneVerified) return err("UNAUTHENTICATED");
    if (!userResult.value.roles.includes(Role.CUSTOMER))
      return err("ACCESS_DENIED");

    const available = this.availability.assertSlotAvailable({
      barberId: input.barberId,
      date: input.date,
      time: input.time,
      durationMinutes: context.value.service.durationMinutes,
    });
    if (!available.ok) return available;

    return this.persistBooking({
      id: input.id,
      barberId: context.value.barber.id,
      barberName: context.value.barber.name,
      serviceId: context.value.service.id,
      serviceName: context.value.service.name,
      durationMinutes: context.value.service.durationMinutes,
      date: input.date,
      time: input.time,
      endTime: addMinutesToTime(
        input.time,
        context.value.service.durationMinutes,
      ),
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      guestName: null,
      guestPhone: null,
      status: AppointmentStatus.BOOKED,
      cancellationReason: null,
      cancellationNote: null,
      confirmationStatus: ConfirmationStatus.NOT_REQUIRED,
      delayMinutes: 0,
      expectedArrivalTime: null,
      bookingSource: BookingSource.CUSTOMER,
      customerAccepted: true,
    });
  }

  bookGuest(input: BookGuestAppointmentInput): Result<Appointment> {
    if (!input.id) return err("INVALID_INPUT");
    const guestName = input.guestName.trim();
    if (!guestName) return err("INVALID_INPUT");

    const guestPhone = input.guestPhone?.trim()
      ? normalizePhone(input.guestPhone)
      : null;
    if (input.guestPhone?.trim() && !guestPhone) return err("INVALID_PHONE");

    const context = this.loadBookingContext(input.barberId, input.serviceId);
    if (!context.ok) return context;
    if (context.value.barber.userId !== input.barberUserId)
      return err("ACCESS_DENIED");

    const available = this.availability.assertSlotAvailable({
      barberId: input.barberId,
      date: input.date,
      time: input.time,
      durationMinutes: context.value.service.durationMinutes,
    });
    if (!available.ok) return available;

    return this.persistBooking({
      id: input.id,
      barberId: context.value.barber.id,
      barberName: context.value.barber.name,
      serviceId: context.value.service.id,
      serviceName: context.value.service.name,
      durationMinutes: context.value.service.durationMinutes,
      date: input.date,
      time: input.time,
      endTime: addMinutesToTime(
        input.time,
        context.value.service.durationMinutes,
      ),
      customerId: null,
      customerName: null,
      customerPhone: null,
      guestName,
      guestPhone,
      status: AppointmentStatus.BOOKED,
      cancellationReason: null,
      cancellationNote: null,
      confirmationStatus: ConfirmationStatus.NOT_REQUIRED,
      delayMinutes: 0,
      expectedArrivalTime: null,
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    });
  }

  private loadBookingContext(
    barberId: string,
    serviceId: string,
  ): Result<BookingContext> {
    const barber = this.repositories.barbers.getById(barberId);
    if (!barber.ok) return barber;
    if (!barber.value) return err("NOT_FOUND");

    const service = this.repositories.services.getById(serviceId);
    if (!service.ok) return service;
    if (!service.value) return err("NOT_FOUND");

    const validated = validateService(service.value, barberId);
    if (!validated.ok) return validated;
    return {
      ok: true,
      value: { barber: barber.value, service: validated.value },
    };
  }

  private persistBooking(appointment: Appointment): Result<Appointment> {
    const created = this.repositories.appointments.create(appointment);
    if (!created.ok) return created;

    const state = this.repositories.appointments.saveInternalState(
      createAppointmentInternalState(created.value),
    );
    return state.ok ? created : state;
  }
}
