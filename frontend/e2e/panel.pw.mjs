import { readFile } from "node:fs/promises";
import { test, expect, login, command } from "./fixtures.mjs";

test("cold direct panel visit uses the production module", async ({ panel, page }) => {
  const assets = await page.evaluate(() => performance.getEntriesByType("resource").map((item) => item.name));
  const { version } = JSON.parse(
    await readFile(
      new URL("../../custom_components/deferred_actions/manifest.json", import.meta.url),
      "utf8",
    ),
  );
  const asset = assets.find((url) => url.includes("/deferred_actions_frontend/deferred-actions-panel.js"));
  expect(new URL(asset).searchParams.get("v")).toBe(version);
  await panel.getByRole("button", { name: "Do something later" }).click();
  await expect(panel.getByRole("heading", { name: "Do something later" })).toBeVisible();
  expect(await command(page, "list")).toHaveProperty("jobs");
});

test("restricted accounts cannot use the panel or read jobs", async ({ server, page }) => {
  await login(page, server, "restricted");
  await page.waitForFunction(
    () => document.querySelector("home-assistant")?.hass?.user?.name === "restricted",
  );
  const allowed = await page
    .locator("home-assistant")
    .evaluate((root) => Boolean(root.hass.panels["deferred-actions"]));
  expect(allowed).toBe(false);
  await expect(page.locator("deferred-actions-panel")).toHaveCount(0);
  await expect(command(page, "list")).rejects.toThrow();
});

test.describe("phone", () => {
  test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });
  test("opens the run-for editor without visiting settings", async ({ panel }) => {
    await panel.locator("button").filter({ hasText: "Run for a while" }).click();
    await expect(panel.locator("h2").filter({ hasText: "Run something for a while" })).toBeVisible();
  });
});
