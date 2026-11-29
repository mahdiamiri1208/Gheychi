import { expect, test } from "@playwright/test";
import { messages } from "../src/messages/fa";
import {
  activate,
  confirmDialog,
  demoAccounts,
  resetDemo,
  switchAccount,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("barber creates a manual guest booking, marks arrival, and completes it", async ({
  page,
}) => {
  await switchAccount(page, demoAccounts.barberArman);
  await page.goto("/barber/appointments/new");

  await page
    .getByRole("combobox", { name: messages.barber.manual.service })
    .click();
  await page.getByRole("option", { name: /^اصلاح مو ·/ }).click();
  await page
    .getByRole("textbox", { name: messages.barber.manual.guestName })
    .fill("مهمان تست");
  await page
    .getByRole("group", { name: messages.barber.manual.time })
    .getByRole("button")
    .first()
    .click();
  await page
    .getByRole("button", { name: messages.barber.manual.create })
    .click();

  await expect(page).toHaveURL(/\/barber\/appointments\/apt-/);
  await activate(
    page.getByRole("button", { name: messages.barber.details.markArrived }),
  );
  await confirmDialog(page, messages.barber.details.markArrived);
  await expect(
    page.getByText(messages.statuses.appointment.ARRIVED, { exact: true }),
  ).toBeVisible();

  await activate(
    page.getByRole("button", { name: messages.barber.details.complete }),
  );
  await confirmDialog(page, messages.barber.details.complete);
  await expect(
    page
      .getByText(messages.statuses.appointment.COMPLETED, { exact: true })
      .first(),
  ).toBeVisible();
});
