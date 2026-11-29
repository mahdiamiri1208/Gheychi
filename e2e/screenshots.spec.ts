import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { Role } from "../src/domain/types";
import { DEMO_IDS } from "../src/mocks/scenarios";
import { resetDemo, setSession } from "./helpers";

const routes = [
  { slug: "public-home", path: "/" },
  { slug: "public-discovery", path: "/barbers" },
  { slug: "public-profile", path: "/barbers/barber-arman" },
  { slug: "auth-login", path: "/auth/login" },
  {
    slug: "customer-dashboard",
    path: "/customer/dashboard",
    userId: DEMO_IDS.users.customer1,
    roles: [Role.CUSTOMER],
  },
  {
    slug: "customer-booking",
    path: "/customer/book/barber-arman",
    userId: DEMO_IDS.users.customer1,
    roles: [Role.CUSTOMER],
  },
  {
    slug: "barber-calendar",
    path: "/barber/calendar",
    userId: DEMO_IDS.users.barberArman,
    roles: [Role.BARBER],
  },
  {
    slug: "barber-appointments",
    path: "/barber/appointments",
    userId: DEMO_IDS.users.barberArman,
    roles: [Role.BARBER],
  },
  {
    slug: "admin-dashboard",
    path: "/admin/dashboard",
    userId: DEMO_IDS.users.admin,
    roles: [Role.ADMIN],
  },
  {
    slug: "admin-application",
    path: "/admin/barber-applications/app-pending",
    userId: DEMO_IDS.users.admin,
    roles: [Role.ADMIN],
  },
] as const;

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("captures the main workspace and public pages", async ({
  page,
}, testInfo) => {
  for (const route of routes) {
    if ("userId" in route) {
      await setSession(page, route.userId, [...route.roles]);
    }
    await page.goto(route.path);
    await expect(page.locator("h1")).toBeVisible();
    await page.addStyleTag({
      content:
        'button[aria-label="ابزارهای نمونه"] { display: none !important; }',
    });
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({
      type: "png",
      fullPage: false,
      animations: "disabled",
    });
    const output = `docs/reference/screenshots/${testInfo.project.name}-${route.slug}.webp`;
    await sharp(png).webp({ quality: 55 }).toFile(output);
  }
});
