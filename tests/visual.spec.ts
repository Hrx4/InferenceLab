import { test, expect } from "@playwright/test";
import { lessons } from "../lib/course";
for (const width of [390, 1440])
  test("concept diagrams " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [slug] of lessons) {
      await page.goto("/learn/" + slug);
      const fig = page.locator("#visual");
      await expect(fig.getByRole("button")).toHaveCount(3);
      for (let i = 0; i < 3; i++) {
        const button = fig.getByRole("button").nth(i);
        await button.click();
        await expect(button).toHaveAttribute("aria-pressed", "true");
        await expect(fig.locator("figcaption")).not.toBeEmpty();
        await expect(fig.getByRole("img")).toBeVisible();
        expect(
          await fig.evaluate((el) => el.scrollWidth <= el.clientWidth),
        ).toBeTruthy();
        if (
          i === 1 &&
          [
            "tokens",
            "copy-on-write",
            "paged",
            "attention",
            "gqa",
            "kv-quantization",
          ].includes(slug)
        )
          await fig.screenshot({
            path: "test-results/diagram-" + slug + width + ".png",
          });
      }
    }
  });
