import { test, expect } from "@playwright/test";
for (const width of [390, 1440])
  test("memory " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/playground");
    const choose = async (i: number, expected: string) => {
      await page.getByLabel("Simulation").selectOption(String(i));
      await expect(page.locator("output")).toContainText(expected);
      await page.locator(".lab").scrollIntoViewIfNeeded();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      await page.screenshot({
        path: "test-results/memory" + i + "-" + width + ".png",
      });
    };
    await choose(11, "21 saved");
    await choose(12, "7 unused");
    await page.getByLabel("Block size").selectOption("2");
    await expect(page.locator("output")).toContainText("3 unused");
    await choose(13, "2 shared");
    await page.getByLabel("Prompt B").fill("find the item in blue box please");
    await expect(page.locator("output")).toContainText("3 shared");
    await choose(14, "2 live");
    await page.getByText("Fork A into B").click();
    await page.getByRole("button", { name: "Append to B" }).click();
    await expect(page.locator("output")).toContainText("3 live");
    await page.getByRole("button", { name: "Release A" }).click();
    await expect(page.locator("output")).toContainText("2 live");
    await choose(15, "16 MiB");
    await choose(16, "4 MiB");
    await page.getByLabel("KV heads").selectOption("4");
    await expect(page.locator("output")).toContainText("8 MiB");
    await choose(17, "2 MiB");
    await choose(18, "8 bytes");
    await page.getByLabel("Bits").selectOption("8");
    await expect(page.locator("output")).toContainText("12 bytes");
    await page.getByText("Read the full explanation").click();
    await expect(page.locator("#explanation")).toContainText("ruler");
    await expect(page.locator(".katex")).toBeVisible();
  });
