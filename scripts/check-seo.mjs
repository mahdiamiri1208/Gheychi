import { spawn, spawnSync } from "node:child_process";

const port = 3103;
const baseURL = `http://127.0.0.1:${port}`;

async function assertPortFree() {
  try {
    await fetch(baseURL);
  } catch {
    return;
  }
  throw new Error(`Port ${port} is already in use.`);
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(baseURL);
      if (response.ok) return;
    } catch {
      // The production server is still starting.
    }
    await new Promise((resolvePromise) => setTimeout(resolvePromise, 500));
  }
  throw new Error("Production server did not start on port 3103.");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

await assertPortFree();
const server = spawn(
  process.platform === "win32" ? "cmd.exe" : "npm",
  process.platform === "win32"
    ? ["/d", "/s", "/c", `npm start -- -p ${port}`]
    : ["start", "--", "-p", String(port)],
  {
    env: {
      ...process.env,
      NEXT_PUBLIC_DEV_TOOLS: "false",
      NEXT_PUBLIC_SITE_URL: baseURL,
    },
    stdio: "ignore",
    detached: process.platform !== "win32",
  },
);

try {
  await waitForServer();

  const profile = await fetch(`${baseURL}/barbers/barber-arman`);
  const html = await profile.text();
  assert(profile.ok, "Public profile did not return 200.");
  assert(/name="robots"[^>]*index/i.test(html), "Public profile is noindex.");
  assert(
    /<link[^>]+rel="canonical"[^>]+href="[^"]+\/barbers\/barber-arman"/i.test(
      html,
    ),
    "Public profile canonical is missing.",
  );
  const jsonLd = [
    ...html.matchAll(
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ].map((match) => JSON.parse(match[1]));
  assert(jsonLd.length > 0, "Public profile JSON-LD is missing.");
  const structured = JSON.stringify(jsonLd);
  assert(
    !/aggregateRating|reviews|telephone|address/i.test(structured),
    "JSON-LD contains excluded fields.",
  );
  for (const privateValue of [
    "09121000009",
    "۰۹۱۲۱۰۰۰۰۰۹",
    "قرار شخصی",
    "مراجعه پزشکی",
  ]) {
    assert(
      !html.includes(privateValue),
      `Public HTML exposes ${privateValue}.`,
    );
  }

  const sitemap = await (await fetch(`${baseURL}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (match) => new URL(match[1]).pathname,
  );
  assert(
    JSON.stringify([...paths].sort()) ===
      JSON.stringify(
        [
          "/",
          "/barbers",
          "/barbers/barber-arman",
          "/barbers/barber-saman",
          "/barbers/barber-bardia",
        ].sort(),
      ),
    "Sitemap does not contain exactly the seed public routes.",
  );

  const robots = await (await fetch(`${baseURL}/robots.txt`)).text();
  for (const path of [
    "/auth/",
    "/customer/",
    "/barber/",
    "/admin/",
    "/appointments/*/confirm",
    "/dev/",
    "/403",
    "/404",
  ]) {
    assert(robots.includes(`Disallow: ${path}`), `Robots misses ${path}.`);
  }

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
  ]) {
    const routeHtml = await (await fetch(`${baseURL}${path}`)).text();
    assert(
      /name="robots"[^>]*noindex/i.test(routeHtml),
      `${path} is not noindex.`,
    );
  }

  console.log("SEO checks passed.");
} finally {
  if (server.pid && process.platform === "win32") {
    spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], {
      stdio: "ignore",
    });
  } else if (server.pid) {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {
      server.kill();
    }
  }
}
