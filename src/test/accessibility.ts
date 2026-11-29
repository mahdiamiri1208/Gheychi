import { expect, vi } from "vitest";
import { axe } from "vitest-axe";

export async function expectAccessible(element: HTMLElement): Promise<void> {
  const canvas = vi
    .spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue(null);
  try {
    const results = await axe(element, {
      rules: {
        "color-contrast": { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  } finally {
    canvas.mockRestore();
  }
}
