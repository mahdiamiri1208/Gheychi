import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(process.cwd(), "src");

function sourceFiles(): string[] {
  return readdirSync(root, { recursive: true })
    .map(String)
    .filter(
      (file) =>
        /\.(ts|tsx)$/.test(file) &&
        !file.includes(".test.") &&
        !file.startsWith("test/"),
    )
    .map((file) => resolve(root, file));
}

function read(file: string): string {
  return readFileSync(file, "utf8");
}

describe("architecture guards", () => {
  it("keeps domain modules pure", () => {
    const domain = sourceFiles().filter((file) =>
      file.startsWith(resolve(root, "domain")),
    );
    const source = domain.map(read).join("\n");
    expect(source).not.toMatch(/from\s+["'](react|next\/|zustand)/);
    expect(source).not.toMatch(/Date\.now\s*\(/);
    expect(source).not.toMatch(/\buse(State|Effect|Memo)\s*\(/);
  });

  it("contains no browser network business layer", () => {
    const source = sourceFiles().map(read).join("\n");
    expect(source).not.toMatch(/\bfetch\s*\(/);
    expect(source).not.toMatch(/\baxios\b/);
    expect(source).not.toMatch(/XMLHttpRequest|WebSocket/);
  });

  it("removes retired phase placeholders", () => {
    const source = sourceFiles().map(read).join("\n");
    expect(source).not.toMatch(/RoutePlaceholder|phasePlaceholder/);
  });

  it("uses central policy values for interactive business rules", () => {
    const source = sourceFiles()
      .filter(
        (file) =>
          file.startsWith(resolve(root, "features")) ||
          file.startsWith(resolve(root, "components")),
      )
      .map(read)
      .join("\n");
    expect(source).not.toMatch(/maxLength=\{255\}/);
    expect(source).not.toMatch(/Array\.from\(\{ length: 5 \}/);
    expect(source).not.toMatch(/rating\s*>=\s*1|rating\s*<=\s*5/);
    expect(source).not.toMatch(/%\s*30\b|\*\s*30\b/);
    expect(source).not.toMatch(/addMinutesToTime\([^,]+,\s*30\)/);
  });
});
