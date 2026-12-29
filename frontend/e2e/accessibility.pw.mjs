import { createRequire } from "node:module";
import { test, expect, command } from "./fixtures.mjs";

const require = createRequire(import.meta.url);
async function audit(panel) {
  const page = panel.page();
  if (!(await page.evaluate(() => Boolean(window.axe))))
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const violations = await panel.evaluate(async (element) => {
    const result = await window.axe.run(element, {
      runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
    });
    return result.violations.map((rule) => [
      rule.id,
      rule.nodes.slice(0, 6).map((node) => [node.target, node.failureSummary]),
    ]);
  });
  expect(violations).toEqual([]);
}

test("keyboard-only dialog focus, Escape and return focus", async ({ panel, page }) => {
  const button = panel.locator(".create-actions button.primary");
  await button.focus();
  await page.keyboard.press("Enter");
  const editor = panel.getByRole("dialog");
  await expect(editor.locator("input[name=name]")).toBeFocused();
  const bounds = await panel.boundingBox();
  const dialog = await editor.boundingBox();
  expect(dialog.x).toBeGreaterThanOrEqual(bounds.x);
  expect(dialog.x + dialog.width).toBeLessThanOrEqual(bounds.x + bounds.width);
  await page.keyboard.press("Shift+Tab");
  await expect(editor.locator(".creation-kind button").last()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(editor.locator(".creation-kind button").first()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(editor.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(editor.getByRole("button", { name: "Create", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(editor.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  const add = editor.getByRole("button", { name: /^add action/i }).first();
  await add.focus();
  await page.keyboard.press("Enter");
  const search = page
    .getByPlaceholder("Search", { exact: true })
    .or(page.getByRole("textbox", { name: /^Search(?: actions?)?$/i }))
    .first();
  await expect(search).toBeVisible();
  await expect(search).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(search).not.toBeVisible();
  await expect(editor).toBeVisible();
  await editor.locator("[name=name]").focus();
  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(button).toBeFocused();
  await command(page, "create", {
    name: "Keyboard timer",
    delay: "00:20:00",
    sequence: { action: "probe.record" },
  });
  const open = panel.getByRole("button", { name: "View details for Keyboard timer" });
  await open.focus();
  await page.keyboard.press("Space");
  await expect(panel.getByRole("dialog", { name: "Keyboard timer" })).toBeVisible();
  const edit = panel.getByRole("button", { name: "Edit action", exact: true });
  await edit.focus();
  await page.keyboard.press("Enter");
  await expect(editor.locator("[name=name]")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(edit).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
});

test("WCAG checks cover the queue and editor with validation feedback", async ({ panel, page }) => {
  await command(page, "create", {
    name: "A11y timer",
    delay: "00:40:00",
    sequence: { action: "probe.record" },
  });
  await expect(panel.locator(".job-title").first()).toBeVisible();
  await audit(panel);
  await panel.locator(".create-actions button.primary").click();
  await panel.locator("[name=name]").fill("Empty draft");
  await panel.locator(".editor-footer button.primary").click();
  await expect(panel.getByRole("alert")).toBeVisible();
  await audit(panel);
});

test.describe("phone", () => {
  test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true });
  test("HA menu and every tab fit and are usable at 360 px", async ({ panel, page }) => {
    const nav = panel.locator("nav");
    expect(await nav.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBeTruthy();
    for (const filter of await nav.locator("button").all()) {
      await expect(filter).toBeInViewport();
      await filter.click();
      await expect(filter).toHaveAttribute("aria-pressed", "true");
    }
    const menu = panel.locator(".heading ha-menu-button, .heading button.app-menu").first();
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(page.locator("ha-sidebar").first()).toBeInViewport();
  });
});
