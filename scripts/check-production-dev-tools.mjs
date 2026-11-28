import { readFile } from "node:fs/promises";

if (process.env.NEXT_PUBLIC_DEV_TOOLS === "true") {
  console.log(
    "Production dev-tool check skipped because dev tools are explicitly enabled.",
  );
  process.exit(0);
}

const homeHtml = await readFile(".next/server/app/index.html", "utf8");
const devHtml = await readFile(
  ".next/server/app/dev/design-system.html",
  "utf8",
);
const devToolsLabel = "ابزارهای نمونه";

if (homeHtml.includes(devToolsLabel) || devHtml.includes(devToolsLabel)) {
  console.error("Production output contains the dev tools panel.");
  process.exit(1);
}
if (!devHtml.includes("صفحه پیدا نشد") || !devHtml.includes("noindex")) {
  console.error(
    "Production /dev/design-system output is not a noindex not-found view.",
  );
  process.exit(1);
}

console.log("Production dev-tool check passed.");
