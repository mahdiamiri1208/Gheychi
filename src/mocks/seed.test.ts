import { describe, expect, it } from "vitest";
import { appConfig, DEMO_TODAY } from "../config/app";
import { WEEK_DAYS, WeekDay } from "../domain/weekday";
import {
  AppointmentStatus,
  BookingSource,
  ClaimStatus,
  ConfirmationStatus,
  NoShowReviewStatus,
  Role,
  type DemoDatabase,
} from "../domain/types";
import { addDays, weekDayIndex } from "../utils/jalali";
import { addMinutesToTime, rangesOverlap, timeToMinutes } from "../utils/time";
import { getWeeklySchedules } from "../repositories/schedule-access";
import { createSeedDatabase, resetDemoData } from "./seed";
import { tehranIso } from "@/test/time";
import { DEMO_IDS } from "./scenarios";

function internalState(database: DemoDatabase, appointmentId: string) {
  const state = database.appointmentInternalStates.find(
    (candidate) => candidate.appointmentId === appointmentId,
  );
  if (!state) throw new Error(`Missing internal state: ${appointmentId}`);
  return state;
}

describe("createSeedDatabase", () => {
  it("is deterministic and returns deeply fresh collections", () => {
    const first = createSeedDatabase();
    const second = createSeedDatabase();

    expect(first).toEqual(second);
    for (const key of Object.keys(first) as (keyof DemoDatabase)[]) {
      expect(first[key]).not.toBe(second[key]);
    }
    expect(first.users[0].roles).not.toBe(second.users[0].roles);
    expect(first.appointmentInternalStates[0].delayHistory).not.toBe(
      second.appointmentInternalStates[0].delayHistory,
    );

    first.users[0].roles.push(Role.CUSTOMER);
    first.services[0].name = "تغییر آزمایشی";
    internalState(
      first,
      DEMO_IDS.appointments.delayedArrived,
    ).delayHistory.push({
      at: tehranIso(DEMO_TODAY, "10:00:00"),
      delayMinutes: 20,
      action: "UPDATED",
    });

    expect(second.users[0].roles).toEqual([Role.ADMIN]);
    expect(second.services[0].name).toBe("اصلاح مو");
    expect(
      internalState(second, DEMO_IDS.appointments.delayedArrived).delayHistory,
    ).toHaveLength(2);
    expect(resetDemoData()).toEqual(second);
  });

  it("contains consistent accounts, services, schedules, and identifiers", () => {
    const database = createSeedDatabase();
    expect(
      database.users.filter((user) => user.roles.includes(Role.ADMIN)),
    ).toHaveLength(1);
    expect(database.customers).toHaveLength(6);
    expect(database.barbers).toHaveLength(3);
    expect(
      database.users.filter(
        (user) =>
          user.roles.includes(Role.CUSTOMER) &&
          user.roles.includes(Role.BARBER),
      ),
    ).toHaveLength(1);

    for (const collection of [
      database.users,
      database.customers,
      database.barbers,
      database.services,
      database.appointments,
      database.blockedTimes,
      database.applications,
      database.noShowReports,
    ]) {
      expect(new Set(collection.map((entity) => entity.id)).size).toBe(
        collection.length,
      );
    }

    for (const customer of database.customers) {
      const user = database.users.find(
        (candidate) => candidate.id === customer.userId,
      );
      expect(user?.roles).toContain(Role.CUSTOMER);
      expect(user?.phone).toBe(customer.phone);
    }
    for (const barber of database.barbers) {
      const user = database.users.find(
        (candidate) => candidate.id === barber.userId,
      );
      expect(user?.roles).toContain(Role.BARBER);
      expect(user?.phone).toBe(barber.phone);
      expect(
        database.services.filter((service) => service.barberId === barber.id),
      ).toHaveLength(4);
      const schedule = getWeeklySchedules(database, barber.id);
      expect(schedule).toHaveLength(WEEK_DAYS.length);
      expect(schedule?.map((entry) => entry.day)).toEqual(WEEK_DAYS);
      expect(schedule?.every((entry) => entry.barberId === barber.id)).toBe(
        true,
      );
      expect(
        schedule?.find((entry) => entry.day === WeekDay.FRIDAY)?.active,
      ).toBe(false);
      expect(appConfig.defaultSchedule.closedDay).toBe(WeekDay.FRIDAY);
    }
  });

  it("maps specific Jalali dates to the canonical Saturday-first schedule entries", () => {
    const database = createSeedDatabase();
    const schedule = getWeeklySchedules(database, DEMO_IDS.barbers.arman);
    const cases = [
      { date: "2026-11-28", day: WeekDay.SATURDAY },
      { date: "2026-11-29", day: WeekDay.SUNDAY },
      { date: "2026-12-04", day: WeekDay.FRIDAY },
    ] as const;

    for (const { date, day } of cases) {
      const mappedDay = weekDayIndex(date);
      expect(mappedDay).toBe(day);
      expect(schedule?.find((entry) => entry.day === mappedDay)).toEqual(
        schedule?.find((entry) => entry.day === day),
      );
    }
    expect(
      schedule?.find((entry) => entry.day === WeekDay.FRIDAY)?.active,
    ).toBe(false);
  });

  it("keeps every appointment inside its weekly schedule without overlaps", () => {
    const database = createSeedDatabase();
    expect(database.blockedTimes.length).toBeGreaterThanOrEqual(4);

    for (const appointment of database.appointments) {
      const service = database.services.find(
        (candidate) => candidate.id === appointment.serviceId,
      );
      const barber = database.barbers.find(
        (candidate) => candidate.id === appointment.barberId,
      );
      const schedule = getWeeklySchedules(database, appointment.barberId)?.find(
        (entry) => entry.day === weekDayIndex(appointment.date),
      );
      expect(service?.barberId).toBe(appointment.barberId);
      expect(appointment.serviceName).toBe(service?.name);
      expect(appointment.durationMinutes).toBe(service?.durationMinutes);
      expect(appointment.endTime).toBe(
        addMinutesToTime(appointment.time, service?.durationMinutes ?? 0),
      );
      expect(appointment.barberName).toBe(barber?.name);
      expect(schedule?.active, JSON.stringify(appointment)).toBe(true);
      expect(timeToMinutes(appointment.time)).toBeGreaterThanOrEqual(
        timeToMinutes(schedule?.startTime ?? "00:00"),
      );
      expect(timeToMinutes(appointment.endTime)).toBeLessThanOrEqual(
        timeToMinutes(schedule?.endTime ?? "00:00"),
      );

      for (const other of database.appointments) {
        if (
          other.id !== appointment.id &&
          other.barberId === appointment.barberId &&
          other.date === appointment.date
        ) {
          expect(
            rangesOverlap(
              appointment.time,
              appointment.endTime,
              other.time,
              other.endTime,
            ),
          ).toBe(false);
        }
      }
      for (const blockedTime of database.blockedTimes) {
        if (
          blockedTime.barberId === appointment.barberId &&
          blockedTime.date === appointment.date
        ) {
          expect(
            rangesOverlap(
              appointment.time,
              appointment.endTime,
              blockedTime.startTime,
              blockedTime.endTime,
            ),
          ).toBe(false);
        }
      }
    }
  });

  it("covers all appointment, claim, application, rating, and review scenarios", () => {
    const database = createSeedDatabase();
    expect(
      new Set(database.appointments.map((appointment) => appointment.status)),
    ).toEqual(new Set(Object.values(AppointmentStatus)));
    expect(
      database.appointments.some(
        (appointment) =>
          appointment.date === DEMO_TODAY &&
          appointment.status === AppointmentStatus.ARRIVED,
      ),
    ).toBe(true);
    expect(
      new Set(database.applications.map((application) => application.status)),
    ).toEqual(new Set(["PENDING", "APPROVED", "REJECTED"]));
    expect(new Set(database.claims.map((claim) => claim.status))).toEqual(
      new Set(Object.values(ClaimStatus)),
    );
    expect(
      new Set(database.noShowReports.map((report) => report.status)),
    ).toEqual(new Set(Object.values(NoShowReviewStatus)));
    expect(
      new Set(
        database.appointments.map(
          (appointment) => appointment.confirmationStatus,
        ),
      ),
    ).toEqual(new Set(Object.values(ConfirmationStatus)));

    for (const claim of database.claims) {
      const appointment = database.appointments.find(
        (candidate) => candidate.id === claim.appointmentId,
      );
      const user = database.users.find(
        (candidate) => candidate.id === claim.userId,
      );
      expect(appointment?.bookingSource).toBe(BookingSource.BARBER);
      expect(appointment?.customerAccepted).toBe(false);
      expect(appointment?.guestPhone).toBe(user?.phone);
      if (claim.status === ClaimStatus.CONFIRMED) {
        expect(appointment?.customerId).not.toBeNull();
        expect(internalState(database, claim.appointmentId).claimedGuest).toBe(
          true,
        );
      } else {
        expect(appointment?.customerId).toBeNull();
      }
    }

    const delayed = internalState(
      database,
      DEMO_IDS.appointments.delayedArrived,
    );
    expect(delayed.delayHistory.map((entry) => entry.action)).toEqual([
      "ANNOUNCED",
      "UPDATED",
    ]);
    expect(delayed.barberDelayRemedyAvailable).toBe(true);
    expect(delayed.maximumAnnouncedDelay).toBe(15);
    expect(delayed.noShowDeadline).not.toBeNull();

    expect(
      internalState(database, DEMO_IDS.appointments.completedRatable)
        .customerRatingEligible,
    ).toBe(true);
    expect(
      internalState(database, DEMO_IDS.appointments.completedRatable)
        .barberRatingEligible,
    ).toBe(true);
    expect(
      internalState(database, DEMO_IDS.appointments.completedIneligible)
        .customerRatingEligible,
    ).toBe(false);
    expect(
      internalState(database, DEMO_IDS.appointments.completedRated)
        .existingCustomerRating,
    ).toBe(5);
    expect(
      internalState(database, DEMO_IDS.appointments.completedRated)
        .existingBarberRating,
    ).toBe(4);
    expect(
      database.ratings.filter(
        (rating) =>
          rating.appointmentId === DEMO_IDS.appointments.completedRated,
      ),
    ).toHaveLength(2);

    expect(
      internalState(database, DEMO_IDS.appointments.noShowConfirmed)
        .noShowPenaltyApplied,
    ).toBe(true);
    expect(
      internalState(database, DEMO_IDS.appointments.noShowPending)
        .noShowPenaltyApplied,
    ).toBe(false);
    expect(
      internalState(database, DEMO_IDS.appointments.noShowDisputed)
        .noShowPenaltyApplied,
    ).toBe(false);

    for (const appointmentId of [
      DEMO_IDS.appointments.confirmationExpired,
      DEMO_IDS.appointments.confirmationRejected,
    ]) {
      expect(
        database.appointments.find(
          (appointment) => appointment.id === appointmentId,
        )?.status,
      ).toBe(AppointmentStatus.CANCELLED);
    }
    const pendingConfirmation = database.historicalConfirmations.find(
      (confirmation) =>
        confirmation.appointmentId ===
        DEMO_IDS.appointments.confirmationPending,
    );
    expect(pendingConfirmation?.code).toBe(
      internalState(database, DEMO_IDS.appointments.confirmationPending)
        .confirmationCode,
    );
    expect(pendingConfirmation?.expiresAt).toBe(
      internalState(database, DEMO_IDS.appointments.confirmationPending)
        .confirmationExpiresAt,
    );

    expect(
      database.appointments.every(
        (appointment) => appointment.date >= addDays(DEMO_TODAY, -10),
      ),
    ).toBe(true);
  });

  it("seeds the Phase 4 BOOKED delay, reschedule, and no-show scenarios", () => {
    const database = createSeedDatabase();
    const delay = database.appointments.find(
      (appointment) =>
        appointment.id === DEMO_IDS.appointments.bookedDelayRemedy,
    );
    expect(delay).toMatchObject({
      status: AppointmentStatus.BOOKED,
      delayMinutes: 20,
      expectedArrivalTime: "10:50",
    });
    expect(
      internalState(database, DEMO_IDS.appointments.bookedDelayRemedy),
    ).toMatchObject({
      barberDelayRemedyAvailable: true,
      maximumAnnouncedDelay: 20,
    });

    const reschedule = database.appointments.find(
      (appointment) =>
        appointment.id === DEMO_IDS.appointments.normalReschedule,
    );
    expect(reschedule?.status).toBe(AppointmentStatus.BOOKED);
    expect(
      internalState(database, DEMO_IDS.appointments.normalReschedule),
    ).toMatchObject({
      rescheduleAvailable: true,
      rescheduleAllowanceRemaining: 1,
    });

    for (const [appointmentId, deadline] of [
      [
        DEMO_IDS.appointments.noShowAcceptedBooked,
        tehranIso(DEMO_TODAY, "11:45:00"),
      ],
      [
        DEMO_IDS.appointments.noShowGuestBooked,
        tehranIso(DEMO_TODAY, "12:45:00"),
      ],
    ] as const) {
      const appointment = database.appointments.find(
        (candidate) => candidate.id === appointmentId,
      );
      expect(appointment?.status).toBe(AppointmentStatus.BOOKED);
      expect(internalState(database, appointmentId).noShowDeadline).toBe(
        deadline,
      );
    }
    expect(
      database.appointments.find(
        (appointment) =>
          appointment.id === DEMO_IDS.appointments.noShowGuestBooked,
      ),
    ).toMatchObject({
      bookingSource: BookingSource.BARBER,
      customerAccepted: false,
    });
  });
});
