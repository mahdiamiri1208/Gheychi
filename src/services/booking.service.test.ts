import { describe, expect, it } from "vitest";
import { DEMO_IDS } from "@/mocks/scenarios";
import {
  AppointmentStatus,
  BookingSource,
  ConfirmationStatus,
} from "@/domain/types";
import { createClientRepository } from "@/repositories/mock";
import { tehranIso } from "@/test/time";
import { addDays } from "@/utils/jalali";
import { createApplicationServices, createServiceRepositoryBundle } from ".";

const monday = addDays("2026-11-28", 2);

function setup() {
  const client = createClientRepository();
  const services = createApplicationServices(
    createServiceRepositoryBundle(client),
    () => new Date(tehranIso("2026-11-28", "08:00:00")),
  );
  return { client, services };
}

describe("AppointmentService customer booking", () => {
  it("creates the exact modern customer appointment state", () => {
    const { client, services } = setup();
    const result = services.appointments.bookCustomer({
      id: "apt-booking-test",
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanStyle,
      customerId: DEMO_IDS.customers.customer1,
      date: monday,
      time: "10:00",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value).toMatchObject({
      id: "apt-booking-test",
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanStyle,
      durationMinutes: 60,
      date: monday,
      time: "10:00",
      endTime: "11:00",
      customerId: DEMO_IDS.customers.customer1,
      status: AppointmentStatus.BOOKED,
      bookingSource: BookingSource.CUSTOMER,
      confirmationStatus: ConfirmationStatus.NOT_REQUIRED,
      customerAccepted: true,
    });
    expect(client.appointments.getInternalState("apt-booking-test")).toEqual({
      ok: true,
      value: expect.objectContaining({ appointmentId: "apt-booking-test" }),
    });
  });

  it("rejects a second booking for a slot that was just taken", () => {
    const { services } = setup();
    const input = {
      id: "apt-race-first",
      barberId: DEMO_IDS.barbers.arman,
      serviceId: DEMO_IDS.services.armanHair,
      customerId: DEMO_IDS.customers.customer1,
      date: monday,
      time: "10:00",
    };

    expect(services.appointments.bookCustomer(input).ok).toBe(true);
    expect(
      services.appointments.bookCustomer({ ...input, id: "apt-race-second" }),
    ).toEqual({ ok: false, error: "SLOT_UNAVAILABLE" });
  });

  it("requires consecutive free slots for a longer service", () => {
    const { services } = setup();
    expect(
      services.appointments.bookCustomer({
        id: "apt-long-first",
        barberId: DEMO_IDS.barbers.arman,
        serviceId: DEMO_IDS.services.armanHair,
        customerId: DEMO_IDS.customers.customer1,
        date: monday,
        time: "10:00",
      }).ok,
    ).toBe(true);

    expect(
      services.appointments.bookCustomer({
        id: "apt-long-second",
        barberId: DEMO_IDS.barbers.arman,
        serviceId: DEMO_IDS.services.armanStyle,
        customerId: DEMO_IDS.customers.customer2,
        date: monday,
        time: "10:00",
      }),
    ).toEqual({ ok: false, error: "SLOT_UNAVAILABLE" });
  });
});
