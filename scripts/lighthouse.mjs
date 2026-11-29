import { spawn, spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { launch } from "chrome-launcher";
import lighthouse from "lighthouse";

const port = 3101;
const baseURL = `http://127.0.0.1:${port}`;
const outputDirectory = resolve("docs/reference/lighthouse");
const routes = [
  { slug: "home", path: "/" },
  { slug: "barbers", path: "/barbers" },
  { slug: "barber-arman", path: "/barbers/barber-arman" },
];
const categories = ["performance", "accessibility", "best-practices", "seo"];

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
  throw new Error("Production server did not start on port 3101.");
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

let chrome;
const results = [];
try {
  await waitForServer();
  chrome = await launch({
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"],
  });
  await mkdir(outputDirectory, { recursive: true });

  for (const route of routes) {
    const runner = await lighthouse(`${baseURL}${route.path}`, {
      port: chrome.port,
      output: "json",
      logLevel: "error",
      onlyCategories: categories,
    });
    const report = JSON.parse(runner.report);
    await writeFile(
      resolve(outputDirectory, `${route.slug}.json`),
      JSON.stringify(report, null, 2),
    );
    const scores = Object.fromEntries(
      categories.map((category) => [
        category,
        Math.round((report.categories[category]?.score ?? 0) * 100),
      ]),
    );
    results.push({ path: route.path, scores });
    console.log(`${route.path}: ${JSON.stringify(scores)}`);
  }
} finally {
  if (chrome) await chrome.kill();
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

const failed = results.some(({ scores }) =>
  categories.some((category) => scores[category] < 90),
);
if (failed) {
  console.error("One or more Lighthouse categories are below 90.");
  process.exitCode = 1;
}
