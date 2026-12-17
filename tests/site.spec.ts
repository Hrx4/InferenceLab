import { test, expect } from "@playwright/test";
for (const width of [1440, 390])
  test("learning " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    async function shot(name: string) {
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      await page.screenshot({ path: "test-results/" + name + width + ".png" });
    }
    await shot("home");
    await page.getByText("Start learning").click();
    await expect(page.locator("#explanation")).toContainText("vocabulary");
    await shot("reader");
    await page.getByRole("link", { name: "Try it", exact: true }).click();
    await expect(page.locator("#experiment")).toBeInViewport();
    await expect(page.locator("output").first()).toContainText("11 tokens");
    await page.getByLabel("Merge vocabulary pieces").uncheck();
    await expect(page.locator("output").first()).toContainText("22 tokens");
    await shot("tokens");
    await page.getByText("Next lesson", { exact: false }).click();
    await expect(page.locator("output").last()).toContainText("1.000");
    await page.getByText("Next lesson", { exact: false }).click();
    await page.getByText("Step", { exact: true }).click();
    await expect(page.locator("output").first()).toContainText("1 generated");
    await page.getByText("Next lesson", { exact: false }).click();
    await page.getByText("Step", { exact: true }).click();
    await expect(page.locator("output").first()).toContainText("6 cached");
    await shot("lesson");
    await page.getByLabel("Bookmark", { exact: true }).click();
    await page.getByText("Mark complete").click();
    await page.reload();
    await expect(page.getByText("Completed · Undo")).toBeVisible();
    await page.getByText("Playground", { exact: true }).click();
    for (let j = 1; j <= 10; j++) {
      await page.getByLabel("Simulation").selectOption(String(j));
      await expect(page.locator("output").first()).toContainText(
        [
          "",
          "100",
          "0.5000",
          "5 free",
          "120",
          "11 tokens",
          "Value mix",
          "0 generated",
          "Value mix",
          "Sum",
          "eligible",
        ][j].replace("100", "%"),
      );
      await expect(page.locator(".quick")).toBeVisible();
      if (j === 10) {
        await page.getByLabel("Greedy decoding").check();
        await expect(page.locator("output")).toContainText("1 eligible");
      }
      await shot("lab" + j);
    }
  });
