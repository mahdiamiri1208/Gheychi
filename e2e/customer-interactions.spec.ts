import { expect, test } from "@playwright/test";
import { messages } from "../src/messages/fa";
import { formatJalaliDate } from "../src/utils/jalali";
import {
  advanceClock,
  confirmDialog,
  demoAccounts,
  resetDemo,
  switchAccount,
  activate,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("customer cancellation is early before the inclusive cutoff", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.customer1);
  await page.goto("/customer/appointments/apt-upcoming-booked");
  await page
    .getByRole("button", { name: messages.customer.cancelAppointment })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(messages.statuses.cancellation.CUSTOMER_EARLY, {
      exact: true,
    }),
  ).toBeVisible();
  await confirmDialog(page, messages.components.dialogs.confirmCancellation);
  await expect(
    page.getByText(messages.statuses.appointment.CANCELLED, { exact: true }),
  ).toBeVisible();
});

test("customer cancellation is late inside the cutoff", async ({ page }) => {
  await switchAccount(page, demoAccounts.customer1);
  await advanceClock(page, 23 * 60 + 30);
  await page.goto("/customer/appointments/apt-upcoming-booked");
  await page
    .getByRole("button", { name: messages.customer.cancelAppointment })
    .click();
  const dialog = page.getByRole("dialog");
  await expect(
    dialog.getByText(messages.statuses.cancellation.CUSTOMER_LATE, {
      exact: true,
    }),
  ).toBeVisible();
});

test("barber delay update enables BARBER_DELAY cancellation for the customer", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.dualBarber);
  await page.goto("/barber/appointments/apt-booked-delay-remedy");
  await activate(
    page.getByRole("button", { name: messages.barber.details.delay }),
  );
  const delayDialog = page.getByRole("dialog");
  await delayDialog
    .getByRole("textbox", { name: messages.components.dialogs.delayMinutes })
    .fill("30");
  await delayDialog
    .getByRole("button", {
      name: messages.components.dialogs.updateDelay,
    })
    .click();
  await expect(delayDialog).toBeHidden();

  await switchAccount(page, demoAccounts.customer4);
  await page.goto("/customer/appointments/apt-booked-delay-remedy");
  await page
    .getByRole("button", { name: messages.customer.cancelAppointment })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByText(messages.statuses.cancellation.BARBER_DELAY, { exact: true }),
  ).toBeVisible();
});

test("delay remedy reschedule preserves the appointment identity", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.customer4);
  await page.goto("/customer/appointments/apt-booked-delay-remedy/reschedule");
  await page
    .getByRole("button", {
      name: new RegExp(messages.reschedule.chooseDate),
    })
    .click();
  await page
    .getByRole("gridcell", {
      name: new RegExp(formatJalaliDate("2026-11-29")),
    })
    .click();
  await activate(
    page
      .getByRole("group", { name: messages.reschedule.chooseTime })
      .getByRole("button")
      .first(),
  );
  await activate(
    page.getByRole("button", { name: messages.reschedule.confirm }),
  );
  await confirmDialog(page, messages.reschedule.confirm);
  await expect(page).toHaveURL(
    /\/customer\/appointments\/apt-booked-delay-remedy$/,
  );
  await expect(page).not.toHaveURL(/reschedule/);
});

test("barber marks no-show after the deadline and customer disputes once", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.dualBarber);
  await page.goto("/barber/appointments/apt-no-show-accepted-booked");
  const markNoShow = page.getByRole("button", {
    name: messages.barber.details.markNoShow,
  });
  await expect(markNoShow).toHaveCount(0);
  await expect(page.getByText(/مهلت ثبت عدم حضور/)).toBeVisible();
  await advanceClock(page, 120);
  await expect(markNoShow).toBeVisible();
  await activate(markNoShow);
  await confirmDialog(page, messages.barber.details.markNoShow);

  await switchAccount(page, demoAccounts.customer3);
  await page.goto(
    "/customer/appointments/apt-no-show-accepted-booked/no-show-response",
  );
  await page
    .getByRole("button", { name: messages.noShowResponse.dispute })
    .click();
  await confirmDialog(page, messages.noShowResponse.dispute);
  await expect(
    page.getByText(messages.statuses.noShow.DISPUTED, { exact: true }),
  ).toBeVisible();
});

test("customer confirms a guest claim without changing its origin label", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.customer1);
  await page.goto("/customer/claims");
  await page.getByRole("button", { name: messages.claims.confirm }).click();
  await confirmDialog(page, messages.claims.confirm);
  await expect(page.getByText(messages.empty.noClaims)).toBeVisible();
  await page.goto("/customer/appointments");
  await expect(
    page.getByText(messages.statuses.bookingOrigin.MANUAL_GUEST, {
      exact: true,
    }),
  ).toBeVisible();
  const claimed = await page.evaluate(() => {
    const database = JSON.parse(
      window.localStorage.getItem("gheychi-demo-database") ?? "{}",
    ).state.database;
    const appointment = database.appointments.find(
      (item: { id: string }) => item.id === "apt-unclaimed-guest",
    );
    const state = database.appointmentInternalStates.find(
      (item: { appointmentId: string }) =>
        item.appointmentId === "apt-unclaimed-guest",
    );
    return {
      customerId: appointment.customerId,
      bookingSource: appointment.bookingSource,
      customerAccepted: appointment.customerAccepted,
      claimedGuest: state.claimedGuest,
    };
  });
  expect(claimed).toEqual({
    customerId: "cus-1",
    bookingSource: "BARBER",
    customerAccepted: false,
    claimedGuest: true,
  });
});
