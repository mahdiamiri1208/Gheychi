import { APP_UTC_OFFSET, appConfig, DEMO_NOW, DEMO_TODAY } from "../config/app";
import { policy } from "../config/policy";
import { WEEK_DAYS } from "../domain/weekday";
import {
  AppointmentStatus,
  ApplicationStatus,
  BookingSource,
  CancellationClassification,
  ClaimStatus,
  ConfirmationStatus,
  NoShowReviewStatus,
  RaterType,
  Role,
  type Appointment,
  type AppointmentClaim,
  type AppointmentInternalState,
  type AppointmentRating,
  type Barber,
  type BarberApplication,
  type BlockedTime,
  type Customer,
  type DemoDatabase,
  type HistoricalConfirmation,
  type NoShowReport,
  type OtpChallenge,
  type Service,
  type User,
  type WeeklySchedule,
} from "../domain/types";
import { addDays } from "../utils/jalali";
import { addMinutesToTime, minutesToTime } from "../utils/time";
import { DEMO_IDS } from "./scenarios";

const dates = {
  today: DEMO_TODAY,
  minus2: addDays(DEMO_TODAY, -2),
  minus3: addDays(DEMO_TODAY, -3),
  minus4: addDays(DEMO_TODAY, -4),
  minus5: addDays(DEMO_TODAY, -5),
  minus6: addDays(DEMO_TODAY, -6),
  minus7: addDays(DEMO_TODAY, -7),
  minus8: addDays(DEMO_TODAY, -8),
  minus9: addDays(DEMO_TODAY, -9),
  minus10: addDays(DEMO_TODAY, -10),
  tomorrow: addDays(DEMO_TODAY, 1),
  monday: addDays(DEMO_TODAY, 2),
  tuesday: addDays(DEMO_TODAY, 3),
  wednesday: addDays(DEMO_TODAY, 4),
  nextSaturday: addDays(DEMO_TODAY, 7),
} as const;

function tehranIso(date: string, time: string): string {
  return `${date}T${time}:00${APP_UTC_OFFSET}`;
}

function shiftDemoNow(minutes: number): string {
  const [hours, minute] = DEMO_NOW.slice(11, 16).split(":").map(Number);
  const shiftedMinutes = hours * 60 + minute + minutes;
  const shiftedDate = addDays(
    DEMO_NOW.slice(0, 10),
    Math.floor(shiftedMinutes / 1440),
  );
  return `${shiftedDate}T${minutesToTime(shiftedMinutes)}:00.000${APP_UTC_OFFSET}`;
}

function buildWeeklySchedule(
  barberId: string,
  dailyHours: readonly (readonly [string, string] | null)[],
): WeeklySchedule[] {
  return WEEK_DAYS.map((day, dayIndex): WeeklySchedule => {
    const interval = dailyHours[dayIndex];
    const active =
      day !== appConfig.defaultSchedule.closedDay && interval !== null;
    return {
      barberId,
      day,
      startTime: interval?.[0] ?? "09:00",
      endTime: interval?.[1] ?? "13:00",
      active,
    };
  });
}

type AppointmentSeed = Pick<
  Appointment,
  "id" | "barberId" | "serviceId" | "date" | "time"
> &
  Partial<
    Omit<
      Appointment,
      | "id"
      | "barberId"
      | "serviceId"
      | "date"
      | "time"
      | "barberName"
      | "serviceName"
      | "durationMinutes"
      | "endTime"
    >
  >;

export function createSeedDatabase(): DemoDatabase {
  const users: User[] = [
    {
      id: DEMO_IDS.users.admin,
      phone: "09121000000",
      phoneVerified: true,
      roles: [Role.ADMIN],
    },
    {
      id: DEMO_IDS.users.customer1,
      phone: "09121000001",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    },
    {
      id: DEMO_IDS.users.customer2,
      phone: "09121000002",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    },
    {
      id: DEMO_IDS.users.customer3,
      phone: "09121000003",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    },
    {
      id: DEMO_IDS.users.customer4,
      phone: "09121000004",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    },
    {
      id: DEMO_IDS.users.customer5,
      phone: "09121000005",
      phoneVerified: true,
      roles: [Role.CUSTOMER],
    },
    {
      id: DEMO_IDS.users.dualBarber,
      phone: "09121000006",
      phoneVerified: true,
      roles: [Role.CUSTOMER, Role.BARBER],
    },
    {
      id: DEMO_IDS.users.barberArman,
      phone: "09121000009",
      phoneVerified: true,
      roles: [Role.BARBER],
    },
    {
      id: DEMO_IDS.users.barberSaman,
      phone: "09121000010",
      phoneVerified: true,
      roles: [Role.BARBER],
    },
  ];

  const customers: Customer[] = [
    {
      id: DEMO_IDS.customers.customer1,
      userId: DEMO_IDS.users.customer1,
      name: "نگار احمدی",
      phone: "09121000001",
    },
    {
      id: DEMO_IDS.customers.customer2,
      userId: DEMO_IDS.users.customer2,
      name: "پارسا مرادی",
      phone: "09121000002",
    },
    {
      id: DEMO_IDS.customers.customer3,
      userId: DEMO_IDS.users.customer3,
      name: "مریم رحیمی",
      phone: "09121000003",
    },
    {
      id: DEMO_IDS.customers.customer4,
      userId: DEMO_IDS.users.customer4,
      name: "نیلوفر کریمی",
      phone: "09121000004",
    },
    {
      id: DEMO_IDS.customers.customer5,
      userId: DEMO_IDS.users.customer5,
      name: "سینا جعفری",
      phone: "09121000005",
    },
    {
      id: DEMO_IDS.customers.dualBarber,
      userId: DEMO_IDS.users.dualBarber,
      name: "بردیا کیانی",
      phone: "09121000006",
    },
  ];

  const barbers: Barber[] = [
    {
      id: DEMO_IDS.barbers.arman,
      userId: DEMO_IDS.users.barberArman,
      name: "آرمان نیک‌روش",
      phone: "09121000009",
      workStartTime: "09:00",
      workEndTime: "18:00",
      slug: "arman-nikroush",
    },
    {
      id: DEMO_IDS.barbers.saman,
      userId: DEMO_IDS.users.barberSaman,
      name: "سامان رستگار",
      phone: "09121000010",
      workStartTime: "10:00",
      workEndTime: "17:00",
      slug: "saman-rostgar",
    },
    {
      id: DEMO_IDS.barbers.bardia,
      userId: DEMO_IDS.users.dualBarber,
      name: "بردیا کیانی",
      phone: "09121000006",
      workStartTime: "08:30",
      workEndTime: "16:30",
      slug: "bardia-kiani",
    },
  ];

  const services: Service[] = [
    {
      id: DEMO_IDS.services.armanHair,
      barberId: DEMO_IDS.barbers.arman,
      name: "اصلاح مو",
      durationMinutes: 30,
      price: 250_000,
    },
    {
      id: DEMO_IDS.services.armanBeard,
      barberId: DEMO_IDS.barbers.arman,
      name: "اصلاح ریش",
      durationMinutes: 30,
      price: 220_000,
    },
    {
      id: DEMO_IDS.services.armanStyle,
      barberId: DEMO_IDS.barbers.arman,
      name: "استایل و مش",
      durationMinutes: 60,
      price: 480_000,
    },
    {
      id: DEMO_IDS.services.armanCombo,
      barberId: DEMO_IDS.barbers.arman,
      name: "اصلاح مو و ریش",
      durationMinutes: 60,
      price: 520_000,
    },
    {
      id: DEMO_IDS.services.samanHair,
      barberId: DEMO_IDS.barbers.saman,
      name: "اصلاح مو",
      durationMinutes: 30,
      price: 280_000,
    },
    {
      id: DEMO_IDS.services.samanBeard,
      barberId: DEMO_IDS.barbers.saman,
      name: "اصلاح ریش",
      durationMinutes: 30,
      price: 240_000,
    },
    {
      id: DEMO_IDS.services.samanStyle,
      barberId: DEMO_IDS.barbers.saman,
      name: "استایل و مش",
      durationMinutes: 60,
      price: 540_000,
    },
    {
      id: DEMO_IDS.services.samanCombo,
      barberId: DEMO_IDS.barbers.saman,
      name: "اصلاح مو و ریش",
      durationMinutes: 60,
      price: 580_000,
    },
    {
      id: DEMO_IDS.services.bardiaHair,
      barberId: DEMO_IDS.barbers.bardia,
      name: "اصلاح مو",
      durationMinutes: 30,
      price: 230_000,
    },
    {
      id: DEMO_IDS.services.bardiaBeard,
      barberId: DEMO_IDS.barbers.bardia,
      name: "اصلاح ریش",
      durationMinutes: 30,
      price: 200_000,
    },
    {
      id: DEMO_IDS.services.bardiaStyle,
      barberId: DEMO_IDS.barbers.bardia,
      name: "استایل و مش",
      durationMinutes: 60,
      price: 450_000,
    },
    {
      id: DEMO_IDS.services.bardiaCombo,
      barberId: DEMO_IDS.barbers.bardia,
      name: "اصلاح مو و ریش",
      durationMinutes: 60,
      price: 490_000,
    },
  ];

  const schedules: WeeklySchedule[] = [
    ...buildWeeklySchedule(DEMO_IDS.barbers.arman, [
      ["09:00", "18:00"],
      ["09:30", "18:30"],
      ["10:00", "19:00"],
      ["10:00", "20:00"],
      ["09:00", "17:00"],
      ["08:30", "16:30"],
      null,
    ]),
    ...buildWeeklySchedule(DEMO_IDS.barbers.saman, [
      ["10:00", "17:00"],
      ["11:00", "20:00"],
      ["09:00", "16:00"],
      ["12:00", "22:00"],
      ["10:00", "18:00"],
      ["09:00", "19:00"],
      null,
    ]),
    ...buildWeeklySchedule(DEMO_IDS.barbers.bardia, [
      ["08:30", "16:30"],
      ["09:00", "15:00"],
      ["12:00", "21:00"],
      ["09:00", "19:00"],
      ["08:30", "17:30"],
      ["13:00", "22:00"],
      null,
    ]),
  ];

  const blockedTimes: BlockedTime[] = [
    {
      id: DEMO_IDS.blockedTimes.armanPersonal,
      barberId: DEMO_IDS.barbers.arman,
      date: dates.tomorrow,
      startTime: "12:00",
      endTime: "13:00",
      reason: "قرار شخصی",
    },
    {
      id: DEMO_IDS.blockedTimes.armanMedical,
      barberId: DEMO_IDS.barbers.arman,
      date: dates.monday,
      startTime: "14:00",
      endTime: "15:00",
      reason: "مراجعه پزشکی",
    },
    {
      id: DEMO_IDS.blockedTimes.samanBreak,
      barberId: DEMO_IDS.barbers.saman,
      date: dates.tomorrow,
      startTime: "15:00",
      endTime: "16:00",
      reason: "استراحت",
    },
    {
      id: DEMO_IDS.blockedTimes.samanDelivery,
      barberId: DEMO_IDS.barbers.saman,
      date: dates.tuesday,
      startTime: "10:00",
      endTime: "11:00",
      reason: "تحویل سفارش ویژه",
    },
    {
      id: DEMO_IDS.blockedTimes.bardiaPrivate,
      barberId: DEMO_IDS.barbers.bardia,
      date: dates.tomorrow,
      startTime: "11:30",
      endTime: "12:00",
      reason: "ملاقات خانوادگی",
    },
    {
      id: DEMO_IDS.blockedTimes.bardiaUnspecified,
      barberId: DEMO_IDS.barbers.bardia,
      date: dates.wednesday,
      startTime: "17:00",
      endTime: "18:00",
      reason: null,
    },
  ];

  function requireService(serviceId: string): Service {
    const service = services.find((candidate) => candidate.id === serviceId);
    if (!service) throw new Error(`Unknown seed service: ${serviceId}`);
    return service;
  }

  function requireBarber(barberId: string): Barber {
    const barber = barbers.find((candidate) => candidate.id === barberId);
    if (!barber) throw new Error(`Unknown seed barber: ${barberId}`);
    return barber;
  }

  function requireCustomer(customerId: string): Customer {
    const customer = customers.find((candidate) => candidate.id === customerId);
    if (!customer) throw new Error(`Unknown seed customer: ${customerId}`);
    return customer;
  }

  function makeAppointment(seed: AppointmentSeed): Appointment {
    const service = requireService(seed.serviceId);
    const barber = requireBarber(seed.barberId);
    const customer = seed.customerId ? requireCustomer(seed.customerId) : null;
    const bookingSource =
      seed.bookingSource ??
      (customer ? BookingSource.CUSTOMER : BookingSource.BARBER);
    return {
      id: seed.id,
      barberId: seed.barberId,
      barberName: barber.name,
      serviceId: seed.serviceId,
      serviceName: service.name,
      durationMinutes: service.durationMinutes,
      date: seed.date,
      time: seed.time,
      endTime: addMinutesToTime(seed.time, service.durationMinutes),
      customerId: customer?.id ?? null,
      customerName: customer?.name ?? null,
      customerPhone: customer?.phone ?? null,
      guestName: seed.guestName ?? null,
      guestPhone: seed.guestPhone ?? null,
      status: seed.status ?? AppointmentStatus.BOOKED,
      cancellationReason: seed.cancellationReason ?? null,
      cancellationNote: seed.cancellationNote ?? null,
      confirmationStatus:
        seed.confirmationStatus ?? ConfirmationStatus.NOT_REQUIRED,
      delayMinutes: seed.delayMinutes ?? 0,
      expectedArrivalTime:
        seed.expectedArrivalTime ??
        (seed.delayMinutes
          ? addMinutesToTime(seed.time, seed.delayMinutes)
          : null),
      bookingSource,
      customerAccepted:
        seed.customerAccepted ??
        (bookingSource === BookingSource.CUSTOMER && customer !== null),
    };
  }

  const appointments: Appointment[] = [
    makeAppointment({
      id: DEMO_IDS.appointments.upcomingBooked,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: dates.tomorrow,
      time: "11:00",
      customerId: DEMO_IDS.customers.customer1,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.delayedArrived,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanCombo,
      date: dates.today,
      time: "09:30",
      customerId: DEMO_IDS.customers.customer1,
      status: AppointmentStatus.ARRIVED,
      delayMinutes: 15,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.arrivedToday,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanStyle,
      date: dates.today,
      time: "10:00",
      customerId: DEMO_IDS.customers.customer4,
      status: AppointmentStatus.ARRIVED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.completedRatable,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: dates.minus2,
      time: "13:00",
      customerId: DEMO_IDS.customers.customer1,
      status: AppointmentStatus.COMPLETED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.completedRated,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanBeard,
      date: dates.minus3,
      time: "15:00",
      customerId: DEMO_IDS.customers.customer2,
      status: AppointmentStatus.COMPLETED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.completedIneligible,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanStyle,
      date: dates.minus4,
      time: "17:00",
      customerId: DEMO_IDS.customers.customer3,
      status: AppointmentStatus.COMPLETED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.cancelledCustomer,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanStyle,
      date: dates.minus5,
      time: "12:00",
      customerId: DEMO_IDS.customers.customer4,
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.CUSTOMER_EARLY,
      cancellationNote: "تغییر برنامه شخصی",
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowPending,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: dates.today,
      time: "09:00",
      customerId: DEMO_IDS.customers.customer2,
      status: AppointmentStatus.NO_SHOW,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowConfirmed,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanBeard,
      date: dates.minus2,
      time: "09:00",
      customerId: DEMO_IDS.customers.customer3,
      status: AppointmentStatus.NO_SHOW,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowDisputed,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: dates.minus2,
      time: "10:00",
      customerId: DEMO_IDS.customers.customer4,
      status: AppointmentStatus.NO_SHOW,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowNotApplicable,
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      date: dates.minus2,
      time: "12:00",
      guestName: "رها شایان",
      guestPhone: "09121000021",
      status: AppointmentStatus.NO_SHOW,
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.unclaimedGuest,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanHair,
      date: dates.tomorrow,
      time: "14:00",
      guestName: "نگار احمدی",
      guestPhone: "09121000001",
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.claimedGuest,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanHair,
      date: dates.monday,
      time: "10:00",
      customerId: DEMO_IDS.customers.customer2,
      guestName: "پارسا مرادی",
      guestPhone: "09121000002",
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.rejectedClaimGuest,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanBeard,
      date: dates.monday,
      time: "11:00",
      guestName: "مریم رحیمی",
      guestPhone: "09121000003",
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.upcomingCustomer,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanCombo,
      date: dates.tuesday,
      time: "16:00",
      customerId: DEMO_IDS.customers.customer5,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.cancelledBarberDelay,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanStyle,
      date: dates.minus3,
      time: "14:00",
      customerId: DEMO_IDS.customers.customer5,
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.BARBER_DELAY,
      cancellationNote: "لغو به دلیل تأخیر آرایشگر",
      delayMinutes: 30,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.confirmationNotRequired,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.tomorrow,
      time: "10:00",
      customerId: DEMO_IDS.customers.customer1,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.confirmationPending,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaBeard,
      date: dates.monday,
      time: "12:00",
      customerId: DEMO_IDS.customers.customer2,
      confirmationStatus: ConfirmationStatus.PENDING,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.confirmationConfirmed,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaCombo,
      date: dates.tuesday,
      time: "09:00",
      customerId: DEMO_IDS.customers.customer3,
      confirmationStatus: ConfirmationStatus.CONFIRMED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.confirmationExpired,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.minus5,
      time: "13:00",
      customerId: DEMO_IDS.customers.customer4,
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.OTHER,
      cancellationNote: "مهلت تأیید نوبت به پایان رسید",
      confirmationStatus: ConfirmationStatus.EXPIRED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.confirmationRejected,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.minus6,
      time: "13:00",
      customerId: DEMO_IDS.customers.customer5,
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.OTHER,
      cancellationNote: "پیشنهاد نوبت توسط مشتری رد شد",
      confirmationStatus: ConfirmationStatus.REJECTED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.completedDualCustomer,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaStyle,
      date: dates.minus4,
      time: "10:00",
      customerId: DEMO_IDS.customers.dualBarber,
      status: AppointmentStatus.COMPLETED,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.completedGuest,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.minus5,
      time: "14:00",
      guestName: "کیان شایان",
      guestPhone: "09121000022",
      status: AppointmentStatus.COMPLETED,
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.cancelledBarberRequest,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaBeard,
      date: dates.minus7,
      time: "16:00",
      customerId: DEMO_IDS.customers.customer2,
      status: AppointmentStatus.CANCELLED,
      cancellationReason: CancellationClassification.BARBER_REQUEST,
      cancellationNote: "تغییر برنامه آرایشگر",
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.upcomingDualCustomer,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.nextSaturday,
      time: "11:00",
      customerId: DEMO_IDS.customers.dualBarber,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.bookedDelayRemedy,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.today,
      time: "10:30",
      customerId: DEMO_IDS.customers.customer4,
      delayMinutes: 20,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.normalReschedule,
      barberId: DEMO_IDS.barbers.saman,
      serviceId: DEMO_IDS.services.samanHair,
      date: dates.today,
      time: "12:30",
      customerId: DEMO_IDS.customers.customer5,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowAcceptedBooked,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaBeard,
      date: dates.today,
      time: "11:30",
      customerId: DEMO_IDS.customers.customer3,
    }),
    makeAppointment({
      id: DEMO_IDS.appointments.noShowGuestBooked,
      barberId: DEMO_IDS.barbers.bardia,
      serviceId: DEMO_IDS.services.bardiaHair,
      date: dates.today,
      time: "12:30",
      guestName: "رها شایان",
      guestPhone: "09121000021",
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    }),
  ];

  const internalOverrides: Record<
    string,
    Partial<Omit<AppointmentInternalState, "appointmentId">>
  > = {
    [DEMO_IDS.appointments.upcomingBooked]: {
      rescheduleAvailable: true,
    },
    [DEMO_IDS.appointments.delayedArrived]: {
      rescheduleAvailable: true,
      barberDelayRemedyAvailable: true,
      maximumAnnouncedDelay: 15,
      noShowDeadline: tehranIso(dates.today, "10:45"),
      delayHistory: [
        {
          at: tehranIso(dates.today, "09:32"),
          delayMinutes: 5,
          action: "ANNOUNCED",
        },
        {
          at: tehranIso(dates.today, "09:45"),
          delayMinutes: 15,
          action: "UPDATED",
        },
      ],
    },
    [DEMO_IDS.appointments.arrivedToday]: {
      noShowDeadline: tehranIso(dates.today, "11:15"),
    },
    [DEMO_IDS.appointments.completedRatable]: {
      customerRatingEligible: true,
      barberRatingEligible: true,
    },
    [DEMO_IDS.appointments.completedRated]: {
      customerRatingEligible: true,
      barberRatingEligible: true,
      existingCustomerRating: 5,
      existingBarberRating: 4,
    },
    [DEMO_IDS.appointments.completedIneligible]: {
      rescheduleAllowanceRemaining: 0,
    },
    [DEMO_IDS.appointments.noShowPending]: {
      noShowDeadline: tehranIso(dates.today, "09:45"),
    },
    [DEMO_IDS.appointments.noShowConfirmed]: {
      noShowDeadline: tehranIso(dates.minus2, "09:45"),
      noShowPenaltyApplied: true,
    },
    [DEMO_IDS.appointments.noShowDisputed]: {
      noShowDeadline: tehranIso(dates.minus2, "10:45"),
    },
    [DEMO_IDS.appointments.noShowNotApplicable]: {
      noShowDeadline: tehranIso(dates.minus2, "12:45"),
    },
    [DEMO_IDS.appointments.claimedGuest]: {
      claimedGuest: true,
    },
    [DEMO_IDS.appointments.cancelledBarberDelay]: {
      barberDelayRemedyAvailable: true,
      maximumAnnouncedDelay: 30,
      delayHistory: [
        {
          at: tehranIso(dates.minus3, "13:50"),
          delayMinutes: 20,
          action: "ANNOUNCED",
        },
        {
          at: tehranIso(dates.minus3, "14:05"),
          delayMinutes: 30,
          action: "UPDATED",
        },
      ],
    },
    [DEMO_IDS.appointments.confirmationPending]: {
      confirmationCode: "483920",
      confirmationExpiresAt: tehranIso(dates.monday, "12:15"),
      confirmationAttempts: 0,
    },
    [DEMO_IDS.appointments.confirmationConfirmed]: {
      confirmationAttempts: 1,
    },
    [DEMO_IDS.appointments.confirmationExpired]: {
      confirmationAttempts: 1,
    },
    [DEMO_IDS.appointments.completedDualCustomer]: {
      customerRatingEligible: true,
      barberRatingEligible: true,
    },
    [DEMO_IDS.appointments.upcomingDualCustomer]: {
      rescheduleAvailable: true,
    },
    [DEMO_IDS.appointments.bookedDelayRemedy]: {
      rescheduleAvailable: true,
      barberDelayRemedyAvailable: true,
      maximumAnnouncedDelay: 20,
      noShowDeadline: tehranIso(dates.today, "11:05"),
      delayHistory: [
        {
          at: tehranIso(dates.today, "09:55"),
          delayMinutes: 20,
          action: "ANNOUNCED",
        },
      ],
    },
    [DEMO_IDS.appointments.normalReschedule]: {
      rescheduleAvailable: true,
      rescheduleAllowanceRemaining: policy.RESCHEDULE_ALLOWANCE,
    },
    [DEMO_IDS.appointments.noShowAcceptedBooked]: {
      noShowDeadline: tehranIso(dates.today, "11:45"),
    },
    [DEMO_IDS.appointments.noShowGuestBooked]: {
      noShowDeadline: tehranIso(dates.today, "12:45"),
    },
  };

  const appointmentInternalStates: AppointmentInternalState[] =
    appointments.map((appointment) => ({
      appointmentId: appointment.id,
      rescheduleAvailable: false,
      rescheduleAllowanceRemaining: policy.RESCHEDULE_ALLOWANCE,
      barberDelayRemedyAvailable: false,
      maximumAnnouncedDelay: 0,
      customerRatingEligible: false,
      barberRatingEligible: false,
      noShowDeadline: null,
      existingCustomerRating: null,
      existingBarberRating: null,
      noShowPenaltyApplied: false,
      delayHistory: [],
      claimedGuest: false,
      confirmationCode: null,
      confirmationExpiresAt: null,
      confirmationAttempts: 0,
      ...internalOverrides[appointment.id],
    }));

  const applications: BarberApplication[] = [
    {
      id: DEMO_IDS.applications.pending,
      userId: DEMO_IDS.users.customer4,
      name: "نیلوفر کریمی",
      workStartTime: "10:00",
      workEndTime: "18:00",
      status: ApplicationStatus.PENDING,
      submittedAt: tehranIso(dates.minus2, "16:20"),
      reviewedAt: null,
      reviewNote: null,
    },
    {
      id: DEMO_IDS.applications.approved,
      userId: DEMO_IDS.users.dualBarber,
      name: "بردیا کیانی",
      workStartTime: "08:30",
      workEndTime: "16:30",
      status: ApplicationStatus.APPROVED,
      submittedAt: tehranIso(dates.minus10, "11:00"),
      reviewedAt: tehranIso(dates.minus8, "09:30"),
      reviewNote: "ساعات کاری و اطلاعات حساب تأیید شد.",
    },
    {
      id: DEMO_IDS.applications.rejected,
      userId: DEMO_IDS.users.customer5,
      name: "سینا جعفری",
      workStartTime: "22:00",
      workEndTime: "23:00",
      status: ApplicationStatus.REJECTED,
      submittedAt: tehranIso(dates.minus9, "18:00"),
      reviewedAt: tehranIso(dates.minus7, "12:00"),
      reviewNote: "بازه ساعت کاری پیشنهادی برای این نسخه قابل تأیید نبود.",
    },
  ];

  const claims: AppointmentClaim[] = [
    {
      appointmentId: DEMO_IDS.appointments.unclaimedGuest,
      userId: DEMO_IDS.users.customer1,
      status: ClaimStatus.PENDING,
      decidedAt: null,
    },
    {
      appointmentId: DEMO_IDS.appointments.claimedGuest,
      userId: DEMO_IDS.users.customer2,
      status: ClaimStatus.CONFIRMED,
      decidedAt: tehranIso(dates.today, "09:10"),
    },
    {
      appointmentId: DEMO_IDS.appointments.rejectedClaimGuest,
      userId: DEMO_IDS.users.customer3,
      status: ClaimStatus.REJECTED,
      decidedAt: tehranIso(dates.today, "08:40"),
    },
  ];

  const ratings: AppointmentRating[] = [
    {
      appointmentId: DEMO_IDS.appointments.completedRated,
      raterType: RaterType.CUSTOMER,
      rating: 5,
      createdAt: tehranIso(dates.minus3, "16:00"),
    },
    {
      appointmentId: DEMO_IDS.appointments.completedRated,
      raterType: RaterType.BARBER,
      rating: 4,
      createdAt: tehranIso(dates.minus3, "16:05"),
    },
  ];

  const noShowReports: NoShowReport[] = [
    {
      id: DEMO_IDS.noShowReports.pending,
      appointmentId: DEMO_IDS.appointments.noShowPending,
      reportingBarberId: DEMO_IDS.barbers.arman,
      status: NoShowReviewStatus.PENDING_CUSTOMER,
      reportedAt: tehranIso(dates.today, "10:00"),
      respondedAt: null,
    },
    {
      id: DEMO_IDS.noShowReports.confirmed,
      appointmentId: DEMO_IDS.appointments.noShowConfirmed,
      reportingBarberId: DEMO_IDS.barbers.arman,
      status: NoShowReviewStatus.CUSTOMER_CONFIRMED_ABSENCE,
      reportedAt: tehranIso(dates.minus2, "09:45"),
      respondedAt: tehranIso(dates.minus2, "10:10"),
    },
    {
      id: DEMO_IDS.noShowReports.disputed,
      appointmentId: DEMO_IDS.appointments.noShowDisputed,
      reportingBarberId: DEMO_IDS.barbers.arman,
      status: NoShowReviewStatus.DISPUTED,
      reportedAt: tehranIso(dates.minus2, "10:45"),
      respondedAt: tehranIso(dates.minus2, "11:05"),
    },
    {
      id: DEMO_IDS.noShowReports.notApplicable,
      appointmentId: DEMO_IDS.appointments.noShowNotApplicable,
      reportingBarberId: DEMO_IDS.barbers.arman,
      status: NoShowReviewStatus.NOT_APPLICABLE,
      reportedAt: tehranIso(dates.minus2, "12:45"),
      respondedAt: null,
    },
  ];

  const historicalConfirmations: HistoricalConfirmation[] = [
    {
      appointmentId: DEMO_IDS.appointments.confirmationPending,
      code: "483920",
      expiresAt: tehranIso(dates.monday, "12:15"),
      attempts: 0,
    },
    {
      appointmentId: DEMO_IDS.appointments.confirmationConfirmed,
      code: "731406",
      expiresAt: tehranIso(dates.tuesday, "09:15"),
      attempts: 1,
    },
    {
      appointmentId: DEMO_IDS.appointments.confirmationExpired,
      code: "195274",
      expiresAt: tehranIso(dates.minus5, "13:15"),
      attempts: 1,
    },
    {
      appointmentId: DEMO_IDS.appointments.confirmationRejected,
      code: "660318",
      expiresAt: tehranIso(dates.minus6, "13:15"),
      attempts: 0,
    },
  ];

  const otpChallenges: OtpChallenge[] = [
    {
      phone: "09121000001",
      code: policy.MOCK_OTP,
      expiresAt: shiftDemoNow(5),
      attempts: 0,
      resendAvailableAt: shiftDemoNow(1),
      createdAt: shiftDemoNow(-4),
    },
    {
      phone: "09121000007",
      code: "000000",
      expiresAt: shiftDemoNow(-5),
      attempts: 1,
      resendAvailableAt: shiftDemoNow(1),
      createdAt: shiftDemoNow(-10),
    },
    {
      phone: "09121000008",
      code: policy.MOCK_OTP,
      expiresAt: shiftDemoNow(10),
      attempts: policy.OTP_MAX_ATTEMPTS,
      resendAvailableAt: shiftDemoNow(2),
      createdAt: shiftDemoNow(-6),
    },
  ];

  const database: DemoDatabase = {
    users,
    customers,
    barbers,
    services,
    appointments,
    appointmentInternalStates,
    schedules,
    blockedTimes,
    applications,
    claims,
    ratings,
    noShowReports,
    otpChallenges,
    historicalConfirmations,
  };

  return structuredClone(database);
}

export function resetDemoData(): DemoDatabase {
  return createSeedDatabase();
}
