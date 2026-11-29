import { expect, test } from "@playwright/test";
import { messages } from "../src/messages/fa";
import { DEMO_IDS } from "../src/mocks/scenarios";
import { Role } from "../src/domain/types";
import {
  confirmDialog,
  demoAccounts,
  fillOtp,
  login,
  resetDemo,
  setSession,
  switchAccount,
} from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("customer applies, admin approves, and OTP reauthentication activates barber access", async ({
  page,
}) => {
  const publicName = "آرایشگر قیچی جدید";
  await switchAccount(page, demoAccounts.customer1);
  await page.goto("/customer/become-a-barber");
  await page
    .getByRole("textbox", { name: /نام عمومی آرایشگر/ })
    .fill(publicName);
  await page
    .getByRole("button", { name: messages.applications.submit })
    .click();
  await expect(
    page.getByText(messages.applications.pendingTitle),
  ).toBeVisible();

  await switchAccount(page, demoAccounts.admin);
  await page.goto("/admin/dashboard");
  await page
    .getByRole("link", { name: new RegExp(publicName) })
    .first()
    .click();
  await page.getByRole("button", { name: messages.admin.approve }).click();
  await confirmDialog(page, messages.admin.approveConfirm);
  await expect(page.getByText(messages.admin.reviewedReadOnly)).toBeVisible();

  await page.evaluate(() => {
    window.localStorage.setItem(
      "gheychi-session",
      JSON.stringify({ state: { session: null }, version: 3 }),
    );
    window.sessionStorage.clear();
  });
  await login(page, "09121000001");
  await page.goto("/customer/barber-applications");
  await expect(
    page.getByText(messages.applications.approvedTitle),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: messages.auth.reauthenticate }),
  ).toBeVisible();

  await page.goto("/barber/dashboard");
  await expect(
    page.getByRole("heading", {
      name: messages.auth.reauthenticationRequiredTitle,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: messages.auth.reauthenticate })
    .click();
  await expect(page).toHaveURL(/\/auth\/verify\?reauth=1/);
  await fillOtp(page);
  await page.getByRole("button", { name: "تأیید کد", exact: true }).click();

  await expect(page).toHaveURL(/\/barber\/dashboard/);
  await expect(
    page.getByRole("heading", { name: messages.barber.dashboard.title }),
  ).toBeVisible();
  await expect(
    page.getByText(messages.barber.dashboard.onboardingTitle),
  ).toBeVisible();

  await page.goto("/barbers");
  await expect(page.getByText(publicName, { exact: true })).toBeVisible();
  const barberId = await page.evaluate((name) => {
    const database = JSON.parse(
      window.localStorage.getItem("gheychi-demo-database") ?? "{}",
    ).state.database;
    return database.barbers.find(
      (barber: { name: string }) => barber.name === name,
    ).id as string;
  }, publicName);
  const profileResponse = await page.request.get(`/barbers/${barberId}`);
  const profileHtml = await profileResponse.text();
  expect(profileHtml).toMatch(/name="robots"[^>]*noindex/i);
});

test("guards distinguish access denial from missing session role activation", async ({
  page,
}) => {
  await page.goto("/customer/dashboard");
  await expect(page).toHaveURL(/\/auth\/login\?returnTo=/);

  await setSession(page, DEMO_IDS.users.customer1, [Role.CUSTOMER]);
  await page.goto("/admin/dashboard");
  await expect(
    page.getByRole("heading", { name: messages.common.accessDenied }),
  ).toBeVisible();

  await setSession(page, DEMO_IDS.users.dualBarber, [Role.CUSTOMER]);
  await page.goto("/barber/dashboard");
  await expect(
    page.getByRole("heading", {
      name: messages.auth.reauthenticationRequiredTitle,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: messages.common.accessDenied }),
  ).toHaveCount(0);
});
