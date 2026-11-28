import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join } from "node:path";

const sourceRoot = join(process.cwd(), "src");
const forbidden = [
  {
    pattern: /\b(?:ml|mr|pl|pr)-[a-zA-Z0-9[\]+./_-]+/g,
    label: "physical margin/padding utility",
  },
  {
    pattern: /\b(?:left|right)-[a-zA-Z0-9[\]+./_-]+/g,
    label: "physical positioning utility",
  },
  {
    pattern: /(?:margin|padding)-(?:left|right)\s*:/g,
    label: "physical CSS margin/padding",
  },
  { pattern: /(?:^|[;\s])(?:left|right)\s*:/g, label: "physical CSS position" },
];

function filesIn(directory) {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory() ? filesIn(path) : [path];
  });
}

const violations = [];
for (const file of filesIn(sourceRoot)) {
  if (![".ts", ".tsx", ".css"].includes(extname(file))) continue;
  const source = readFileSync(file, "utf8");
  for (const rule of forbidden) {
    for (const match of source.matchAll(rule.pattern)) {
      violations.push(`${file}: ${rule.label}: ${match[0]}`);
    }
  }
}

if (violations.length > 0) {
  console.error("Logical-property check failed:\n" + violations.join("\n"));
  process.exit(1);
}

console.log("Logical-property check passed.");
