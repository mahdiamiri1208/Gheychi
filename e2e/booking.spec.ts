import { expect, test } from "@playwright/test";
import { messages } from "../src/messages/fa";
import { activate, fillOtp, resetDemo } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("visitor selects a slot, verifies OTP, creates a profile, and books", async ({
  page,
}) => {
  await page.goto("/barbers/barber-arman");
  await activate(
    page.getByRole("button", {
      name: `${messages.components.actions.select} اصلاح مو`,
      exact: true,
    }),
  );

  const dates = page.getByRole("group", { name: messages.public.selectDate });
  await activate(dates.getByRole("button").nth(1));
  const times = page.getByRole("group", {
    name: messages.components.time.chooseSlot,
  });
  await activate(times.getByRole("button").first());
  await activate(
    page.getByRole("button", { name: messages.public.continueBooking }),
  );

  await expect(page).toHaveURL(/\/auth\/login\?returnTo=/);
  await page.getByRole("textbox", { name: /شماره موبایل/ }).fill("09123456789");
  await page.getByRole("button", { name: "ارسال کد تأیید" }).click();
  await fillOtp(page);
  await page.getByRole("button", { name: "تأیید کد", exact: true }).click();

  await expect(page).toHaveURL(/\/auth\/complete-profile/);
  await page.getByRole("textbox", { name: /نام نمایشی/ }).fill("مهمان آزمایشی");
  await page.getByRole("button", { name: "ذخیره پروفایل" }).click();

  await expect(page).toHaveURL(/\/customer\/book\/barber-arman/);
  await expect(
    page.getByRole("heading", { name: messages.customer.booking.reviewTitle }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: messages.customer.booking.confirmBooking,
    })
    .click();
  await expect(
    page.getByRole("heading", {
      name: messages.customer.booking.successTitle,
    }),
  ).toBeVisible();
});
