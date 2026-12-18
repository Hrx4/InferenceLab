import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test("scheduling " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/playground");
    for (const [j, metric] of [
      "Memory bound",
      "Tick 0",
      "Tick 0",
      "Round 1",
      "Round 1",
      "22.47 ms",
      "Worker A",
    ].entries()) {
      await page.getByLabel("Simulation").selectOption(String(j + 19));
      await expect(page.locator("output")).toContainText(metric);
      if (j === 1 || j === 2) {
        await page.getByRole("button", { name: "Step", exact: true }).click();
        await page.getByRole("button", { name: "Step", exact: true }).click();
        await expect(page.locator("output")).toContainText(
          j === 1 ? "Waiting: C" : "Waiting: none",
        );
        await expect(page.locator(".summaryline")).toContainText(
          j === 1 ? "9 rounds" : "7 rounds",
        );
      }
      if (j === 3 || j === 4) {
        await page
          .getByLabel(j === 3 ? "Chunk cap" : "Budget", { exact: true })
          .press("Home");
        await expect(page.locator(".summaryline")).toContainText(
          j === 3 ? "12 rounds" : "10 rounds",
        );
        await page.getByRole("button", { name: "Play", exact: true }).click();
        await expect(page.locator("output")).toContainText("Round 2");
        await page.getByRole("button", { name: "Pause" }).click();
      }
      if (j === 6) {
        await page.getByLabel("A queue (ms)").press("End");
        await expect(page.locator("output")).toContainText("Worker B");
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page
        .locator(".plan")
        .screenshot({ path: "test-results/plan" + j + "-" + width + ".png" });
    }
  });
