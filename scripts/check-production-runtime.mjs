import { spawn, spawnSync } from "node:child_process";

const port = 3102;
const baseURL = `http://127.0.0.1:${port}`;
const devToolsLabel = "ابزارهای نمونه";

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
  throw new Error("Production server did not start on port 3102.");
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

  const home = await fetch(`${baseURL}/`);
  const homeHtml = await home.text();
  assert(home.ok, "Production home did not return 200.");
  assert(
    !homeHtml.includes(devToolsLabel),
    "Production home exposes dev tools.",
  );

  const dev = await fetch(`${baseURL}/dev/design-system`);
  assert(
    dev.status === 404,
    "Production /dev/design-system did not return 404.",
  );

  const forbidden = await fetch(`${baseURL}/403`);
  const forbiddenHtml = await forbidden.text();
  assert(forbidden.ok, "Production /403 did not render.");
  assert(
    forbiddenHtml.includes("دسترسی مجاز نیست"),
    "/403 content is missing.",
  );
  assert(forbiddenHtml.includes("noindex"), "/403 is not noindex.");

  const notFound = await fetch(`${baseURL}/404`);
  const notFoundHtml = await notFound.text();
  assert(notFoundHtml.includes("صفحه پیدا نشد"), "/404 content is missing.");
  assert(notFoundHtml.includes("noindex"), "/404 is not noindex.");

  const unknown = await fetch(`${baseURL}/missing-production-route`);
  assert(
    unknown.status === 404,
    "Unknown production route did not return 404.",
  );

  const login = await fetch(`${baseURL}/auth/login`);
  const loginHtml = await login.text();
  assert(login.ok, "Production login did not render.");
  assert(loginHtml.includes("noindex"), "/auth/login is not noindex.");

  console.log("Production runtime checks passed.");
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
