import { describe, expect, it } from "vitest";
import { appConfig } from "@/config/app";
import { WeekDay } from "@/domain/weekday";
import { ApplicationStatus, Role, type MockSession } from "@/domain/types";
import { DEMO_IDS } from "@/mocks/scenarios";
import { createClientRepository } from "@/repositories/mock";
import { buildPublicBarberCatalog } from "./barber.service";
import {
  TEST_NOW,
  expectDomainError,
  unwrap,
} from "@/domain/policies/test-fixtures";
import {
  createApplicationServices,
  createServiceRepositoryBundle,
} from "./index";

const customerSession: MockSession = {
  userId: DEMO_IDS.users.customer1,
  activeSessionRoles: [Role.CUSTOMER],
  authenticated: true,
};
const applicantSession: MockSession = {
  userId: DEMO_IDS.users.customer4,
  activeSessionRoles: [Role.CUSTOMER],
  authenticated: true,
};
const adminSession: MockSession = {
  userId: DEMO_IDS.users.admin,
  activeSessionRoles: [Role.ADMIN],
  authenticated: true,
};

function setup() {
  const client = createClientRepository();
  const services = createApplicationServices(
    createServiceRepositoryBundle(client),
    () => TEST_NOW,
  );
  return { client, services };
}

function submission(id = "app-new") {
  return {
    id,
    userId: DEMO_IDS.users.customer1,
    name: "  سالن مشترک  ",
    workStartTime: "09:00",
    workEndTime: "18:00",
  };
}

describe("barber application service", () => {
  it("submits a normalized verified-customer application and blocks a second pending one", () => {
    const { services } = setup();
    const created = unwrap(
      services.applications.submit(submission(), customerSession),
    );
    expect(created).toMatchObject({
      name: "سالن مشترک",
      status: ApplicationStatus.PENDING,
      submittedAt: TEST_NOW.toISOString(),
      reviewedAt: null,
      reviewNote: null,
    });
    expectDomainError(
      services.applications.submit(
        submission("app-duplicate"),
        customerSession,
      ),
      "APPLICATION_ALREADY_PENDING",
    );
  });

  it("rejects invalid hours, unverified phones, and existing barbers", () => {
    const { client, services } = setup();
    expectDomainError(
      services.applications.submit(
        { ...submission(), workStartTime: "09:15" },
        customerSession,
      ),
      "APPLICATION_INVALID",
    );
    client.update((database) => {
      const user = database.users.find(
        (candidate) => candidate.id === DEMO_IDS.users.customer1,
      );
      if (user) user.phoneVerified = false;
    });
    expectDomainError(
      services.applications.submit(submission(), customerSession),
      "APPLICATION_INVALID",
    );

    const dualSession = {
      ...customerSession,
      userId: DEMO_IDS.users.dualBarber,
    };
    expectDomainError(
      services.applications.submit(
        { ...submission(), userId: DEMO_IDS.users.dualBarber },
        dualSession,
      ),
      "ALREADY_BARBER",
    );
  });

  it("prevents a customer from reading or reviewing another user's application", () => {
    const { client, services } = setup();
    const before = unwrap(
      client.applications.getById(DEMO_IDS.applications.pending),
    );
    expectDomainError(
      services.applications.getForUser(
        DEMO_IDS.applications.pending,
        customerSession,
      ),
      "ACCESS_DENIED",
    );
    expectDomainError(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "REJECTED",
          reviewNote: "رد آزمایشی",
        },
        customerSession,
      ),
      "ACCESS_DENIED",
    );
    expect(
      unwrap(client.applications.getById(DEMO_IDS.applications.pending)),
    ).toEqual(before);
    expect(
      unwrap(services.applications.listForUser(customerSession)).every(
        (application) => application.userId === customerSession.userId,
      ),
    ).toBe(true);
  });

  it("prevents non-admin listing and spoofed applicant submission", () => {
    const { services } = setup();
    expectDomainError(
      services.applications.listForAdmin(customerSession),
      "ACCESS_DENIED",
    );
    expectDomainError(
      services.applications.getForAdmin(
        DEMO_IDS.applications.pending,
        customerSession,
      ),
      "ACCESS_DENIED",
    );
    expectDomainError(
      services.applications.submit(
        { ...submission(), userId: DEMO_IDS.users.customer4 },
        customerSession,
      ),
      "ACCESS_DENIED",
    );
  });

  it("exposes application phone details only to an active admin", () => {
    const { services } = setup();
    const applications = unwrap(
      services.applications.listForAdmin(adminSession),
    );
    expect(applications).toHaveLength(3);
    expect(applications[0]).toHaveProperty("applicantPhone");
    const detail = unwrap(
      services.applications.getForAdmin(
        DEMO_IDS.applications.pending,
        adminSession,
      ),
    );
    expect(detail?.applicantPhone).toBe("09121000004");
  });

  it("requires a rejection note, saves it, and allows the applicant to reapply", () => {
    const { services } = setup();
    expectDomainError(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "REJECTED",
          reviewNote: "   ",
        },
        adminSession,
      ),
      "APPLICATION_INVALID",
    );
    const rejected = unwrap(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "REJECTED",
          reviewNote: "  ساعت‌ها نیاز به بازبینی دارد  ",
        },
        adminSession,
      ),
    );
    expect(rejected.application).toMatchObject({
      status: ApplicationStatus.REJECTED,
      reviewNote: "ساعت‌ها نیاز به بازبینی دارد",
      reviewedAt: TEST_NOW.toISOString(),
    });
    expect(
      unwrap(services.applications.listForUser(applicantSession))[0].reviewNote,
    ).toBe("ساعت‌ها نیاز به بازبینی دارد");
    expect(
      unwrap(
        services.applications.submit(
          {
            ...submission("app-reapply"),
            userId: DEMO_IDS.users.customer4,
          },
          applicantSession,
        ),
      ).status,
    ).toBe(ApplicationStatus.PENDING);
  });

  it("approves into an empty barber workspace with a barberId-keyed Friday-closed schedule", () => {
    const { client, services } = setup();
    const sessionBefore = structuredClone(applicantSession);
    const reviewed = unwrap(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "APPROVED",
          barberId: "barber-new",
        },
        adminSession,
      ),
    );
    expect(reviewed.application.status).toBe(ApplicationStatus.APPROVED);
    expect(reviewed.user.roles).toEqual([Role.CUSTOMER, Role.BARBER]);
    expect(reviewed.barber).toMatchObject({
      id: "barber-new",
      userId: DEMO_IDS.users.customer4,
      name: "نیلوفر کریمی",
      workStartTime: "10:00",
      workEndTime: "18:00",
    });
    expect(reviewed.schedules).toHaveLength(7);
    expect(
      reviewed.schedules.every((entry) => entry.barberId === "barber-new"),
    ).toBe(true);
    expect(
      reviewed.schedules.find((entry) => entry.day === WeekDay.FRIDAY)?.active,
    ).toBe(false);
    expect(
      reviewed.schedules
        .filter((entry) => entry.day !== appConfig.defaultSchedule.closedDay)
        .every((entry) => entry.active),
    ).toBe(true);
    expect(unwrap(client.services.listByBarberId("barber-new"))).toEqual([]);
    const publicCatalog = buildPublicBarberCatalog(client.getSnapshot());
    expect(
      publicCatalog.find((entry) => entry.barber.id === "barber-new"),
    ).toMatchObject({
      barber: { name: "نیلوفر کریمی" },
      services: [],
    });
    expect(applicantSession).toEqual(sessionBefore);
  });

  it("makes reviewed applications read-only", () => {
    const { services } = setup();
    unwrap(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "APPROVED",
          barberId: "barber-new",
        },
        adminSession,
      ),
    );
    expectDomainError(
      services.applications.review(
        {
          applicationId: DEMO_IDS.applications.pending,
          decision: "REJECTED",
          reviewNote: "دیگر قابل بررسی نیست",
        },
        adminSession,
      ),
      "APPLICATION_ALREADY_REVIEWED",
    );
  });
});
