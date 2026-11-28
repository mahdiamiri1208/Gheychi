import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Logo } from "./Logo";

afterEach(cleanup);

describe("Logo", () => {
  it.each(["full", "icon", "light-on-dark", "dark-on-light"] as const)(
    "keeps the %s variant on a dark indigo plate",
    (variant) => {
      render(<Logo variant={variant} />);
      expect(screen.getByRole("link", { name: "قیچی" })).toHaveClass(
        "bg-indigo-950",
      );
    },
  );
});
