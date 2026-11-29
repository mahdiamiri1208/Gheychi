import { expect, type Locator, type Page } from "@playwright/test";
import { DEMO_NOW } from "../src/config/app";
import { Role } from "../src/domain/types";

export const demoAccounts = {
  admin: "حساب کاربری · مدیریت",
  customer1: "نگار احمدی · مشتری",
  customer2: "پارسا مرادی · مشتری",
  customer3: "مریم رحیمی · مشتری",
  customer4: "نیلوفر کریمی · مشتری",
  customer5: "سینا جعفری · مشتری",
  barberArman: "آرمان نیک‌روش · آرایشگر",
  dualBarber: "بردیا کیانی · مشتری، آرایشگر",
} as const;

export async function resetDemo(page: Page): Promise<void> {
  await page.goto("/");
  await page.evaluate((nowIso) => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem(
      "gheychi-clock",
      JSON.stringify({
        state: { nowIso, mode: "manual" },
        version: 3,
      }),
    );
  }, DEMO_NOW);
  await page.reload();
  await expect(page.locator("h1")).toBeVisible();
}

async function openDevTools(page: Page): Promise<void> {
  const trigger = page.getByRole("button", { name: "ابزارهای نمونه" });
  if ((await trigger.getAttribute("aria-expanded")) !== "true") {
    await trigger.click();
  }
  await expect(
    page.getByRole("dialog", { name: "ابزارهای نمونه" }),
  ).toBeVisible();
}

async function closeDevTools(page: Page): Promise<void> {
  const panel = page.getByRole("dialog", { name: "ابزارهای نمونه" });
  await panel.getByRole("button", { name: "بستن", exact: true }).click();
  await expect(panel).toBeHidden();
}

export async function switchAccount(
  page: Page,
  accountLabel: (typeof demoAccounts)[keyof typeof demoAccounts],
): Promise<void> {
  await openDevTools(page);
  const panel = page.getByRole("dialog", { name: "ابزارهای نمونه" });
  await panel.getByRole("combobox", { name: "تغییر حساب" }).click();
  await page.getByRole("option", { name: accountLabel, exact: true }).click();
  await closeDevTools(page);
}

export async function advanceClock(page: Page, minutes: number): Promise<void> {
  await openDevTools(page);
  const panel = page.getByRole("dialog", { name: "ابزارهای نمونه" });
  await panel
    .getByRole("textbox", { name: "تعداد دقیقه" })
    .fill(String(minutes));
  await panel.getByRole("button", { name: "پرش با مقدار دلخواه" }).click();
  await closeDevTools(page);
}

export async function setSession(
  page: Page,
  userId: string,
  roles: Role[],
): Promise<void> {
  await page.goto("/");
  await page.evaluate(
    ({ id, activeRoles }) => {
      window.localStorage.setItem(
        "gheychi-session",
        JSON.stringify({
          state: {
            session: {
              userId: id,
              activeSessionRoles: activeRoles,
              authenticated: true,
            },
          },
          version: 3,
        }),
      );
    },
    { id: userId, activeRoles: roles },
  );
  await page.reload();
}

export async function fillOtp(page: Page, code = "123456"): Promise<void> {
  const inputs = page.locator('input[inputmode="numeric"]');
  await expect(inputs).toHaveCount(6);
  for (let index = 0; index < code.length; index += 1) {
    await inputs.nth(index).fill(code[index]);
  }
}

export async function login(
  page: Page,
  phone: string,
  customerName?: string,
): Promise<void> {
  await page.goto("/auth/login");
  await page.getByRole("textbox", { name: /شماره موبایل/ }).fill(phone);
  await page.getByRole("button", { name: "ارسال کد تأیید" }).click();
  await expect(page).toHaveURL(/\/auth\/verify/);
  await fillOtp(page);
  await page.getByRole("button", { name: "تأیید کد", exact: true }).click();
  if (customerName) {
    await expect(page).toHaveURL(/\/auth\/complete-profile/);
    await page.getByRole("textbox", { name: /نام نمایشی/ }).fill(customerName);
    await page.getByRole("button", { name: "ذخیره پروفایل" }).click();
  }
}

export async function confirmDialog(
  page: Page,
  confirmLabel: string,
): Promise<void> {
  const dialog = page.getByRole("dialog");
  await activate(
    dialog.getByRole("button", { name: confirmLabel, exact: true }),
  );
}

export async function activate(locator: Locator): Promise<void> {
  await locator.focus();
  await locator.press("Enter");
}
