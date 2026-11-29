import { expect, test } from "@playwright/test";
import { messages } from "../src/messages/fa";
import { DEMO_IDS } from "../src/mocks/scenarios";
import { fillOtp, resetDemo } from "./helpers";

test.beforeEach(async ({ page }) => {
  await resetDemo(page);
});

test("historical confirmation rejects a wrong code and accepts the correct code", async ({
  page,
}) => {
  await page.goto("/appointments/apt-confirmation-pending/confirm");
  await fillOtp(page, "111111");
  await page
    .getByRole("button", { name: messages.historicalConfirmation.verify })
    .click();
  await expect(
    page.getByText(messages.historicalConfirmation.invalid),
  ).toBeVisible();

  await fillOtp(page, "483920");
  await page
    .getByRole("button", { name: messages.historicalConfirmation.verify })
    .click();
  await expect(
    page.getByText(messages.historicalConfirmation.success, { exact: true }),
  ).toBeVisible();
});

test("historical confirmation shows the expired state", async ({ page }) => {
  await page.goto("/appointments/apt-confirmation-expired/confirm");
  await expect(
    page.getByText(messages.historicalConfirmation.expired, { exact: true }),
  ).toBeVisible();
});

test("public SEO metadata and JSON-LD expose no private data", async ({
  request: api,
}) => {
  const response = await api.get("/barbers/barber-arman");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toMatch(/name="robots"[^>]*index/i);
  expect(html).toMatch(
    /<link[^>]+rel="canonical"[^>]+href="[^"]+\/barbers\/barber-arman"/i,
  );
  const jsonLd = [
    ...html.matchAll(
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => JSON.parse(match[1]) as unknown);
  expect(jsonLd.length).toBeGreaterThan(0);
  const serialized = JSON.stringify(jsonLd);
  expect(serialized).not.toMatch(/aggregateRating|reviews|telephone|address/i);
  expect(html).not.toContain("09121000009");
  expect(html).not.toContain("۰۹۱۲۱۰۰۰۰۰۹");
  expect(html).not.toContain("قرار شخصی");
  expect(html).not.toContain("مراجعه پزشکی");
});

test("sitemap and robots contain only the intended public seed routes", async ({
  request: api,
}) => {
  const sitemap = await (await api.get("/sitemap.xml")).text();
  for (const barberId of [
    DEMO_IDS.barbers.arman,
    DEMO_IDS.barbers.saman,
    DEMO_IDS.barbers.bardia,
  ]) {
    expect(sitemap).toContain(`/barbers/${barberId}`);
  }
  expect(sitemap).not.toContain("/customer/");
  expect(sitemap).not.toContain("/barber/");
  expect(sitemap).not.toContain("/admin/");

  const robots = await (await api.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /auth/");
  expect(robots).toContain("Disallow: /customer/");
  expect(robots).toContain("Disallow: /barber/");
  expect(robots).toContain("Disallow: /admin/");
  expect(robots).toContain("Disallow: /dev/");
});

test("private compatibility and workspace routes are noindex", async ({
  request: api,
}) => {
  for (const path of [
    "/auth/login",
    "/auth/verify",
    "/auth/complete-profile",
    "/customer/dashboard",
    "/barber/dashboard",
    "/admin/dashboard",
    "/appointments/apt-confirmation-pending/confirm",
    "/403",
    "/404",
    "/dev/design-system",
  ]) {
    const html = await (await api.get(path)).text();
    expect(html, path).toMatch(/name="robots"[^>]*noindex/i);
  }
});
