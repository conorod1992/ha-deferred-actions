import { test, expect, command } from "./fixtures.mjs";

test("row menus close outside or on Escape and a completed job can run again in two hours", async ({ panel, page }) => {
  const name = "Another cycle";
  const { job } = await command(page, "create", {
    name, delay: "00:20:00", sequence: { action: "probe.record" },
  });
  const row = panel.locator("article.job").filter({ hasText: name });
  const toggle = row.getByTitle("More actions");
  await toggle.click();
  await expect(row.locator(".menu")).toBeVisible();
  // WebKit can report the outer HA host for a nested native search input.
  // Send an actual pointer click and verify it reached the intended field.
  const search = panel.locator('input[type="search"]');
  await search.evaluate((input) => input.scrollIntoView({ block: "center" }));
  const box = await search.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(search).toBeFocused();
  await expect(row.locator(".menu")).toHaveCount(0);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await command(page, "execute_now", { job_id: job.id });
  await panel.locator("nav").getByRole("button", { name: /History/ }).click();
  await row.getByRole("button", { name: "Schedule again", exact: true }).click();
  const dialog = panel.locator("form.dialog.small");
  await dialog.locator("[name=delay_unit]").selectOption("hours");
  await dialog.locator("[name=delay_value]").fill("2");
  await dialog.locator("button.primary").click();
  await expect(dialog).toHaveCount(0);
  const copy = (await command(page, "get", { name: name + " (copy)" })).job;
  expect(copy.seconds_remaining).toBeGreaterThan(7100);
  expect(copy.seconds_remaining).toBeLessThanOrEqual(7200);
});

test("Run now leaves Create available and Stop ends the remaining steps", async ({ panel, page }) => {
  const name = "Long running script";
  const { job } = await command(page, "create", {
    name,
    delay: "02:00:00",
    sequence: [{ delay: "00:20:00" }, { action: "probe.record" }],
  });
  const row = panel.locator("article.job").filter({ hasText: name });
  await row.getByTitle("More actions").click();
  await row.getByRole("button", { name: "Run now", exact: true }).click();
  await panel.locator(".confirmation button.primary").click();
  const stop = row.getByRole("button", { name: "Stop" });
  await expect(stop).toBeVisible();
  const running = panel.locator("section.queue-group").filter({ hasText: name });
  await expect(running.locator("h2")).toContainText("Running");
  await expect(panel.locator("nav .active")).toContainText("Active");
  const count = await panel.locator("article.job").count();
  await expect(panel.locator("nav .active span")).toHaveText(String(count));
  await panel.locator('input[type="search"]').fill("running");
  await panel.locator(".create-actions button.primary").click();
  await panel.locator("input[name=name]").fill("While running");
  await panel.locator(".action-editor .editor-mode-toggle").click();
  await panel.locator("[name=yaml]").fill("action: probe.record");
  await panel.locator(".editor-footer button.primary").click();
  await expect(panel.locator(".editor-dialog")).toHaveCount(0);
  await expect(panel.getByText("While running", { exact: true }).first()).toBeVisible();
  const scheduled = panel.locator("section.queue-group").filter({ hasText: "While running" });
  await expect(scheduled.locator("h2")).toContainText("Next");
  await expect(panel.locator("nav .active span")).toHaveText(String(count + 1));
  await stop.click();
  await panel.locator(".confirmation button.primary").click();
  await expect(row).toHaveCount(0);
  expect((await command(page, "get", { job_id: job.id })).job.status).toBe("cancelled");
});

test("History puts the most recently finished job first and has no overdue text", async ({ panel, page }) => {
  for (const [name, delay] of [
    ["Older completion", "01:00:00"],
    ["Newer completion", "03:00:00"],
  ]) {
    const { job } = await command(page, "create", { name, delay, sequence: { action: "probe.record" } });
    await command(page, "execute_now", { job_id: job.id });
  }
  await panel
    .locator("nav")
    .getByRole("button", { name: /History/ })
    .click();
  const rows = panel.locator("article.job");
  await expect(rows.first()).toContainText("Newer completion");
  await expect(rows.first()).toContainText("Finished");
  await expect(rows.nth(1)).toContainText("Older completion");
  await expect(panel.locator("main")).not.toContainText("overdue by");
  await rows.first().click();
  await expect(panel.locator(".dialog.wide")).toContainText("Finished");
  await expect(panel.locator(".dialog.wide")).not.toContainText("overdue by");
});

test("removing the last use of a tag cannot leave a hidden queue filter", async ({ panel, page }) => {
  const name = "Filter should reset";
  const { job } = await command(page, "create", {
    name,
    tags: ["only-filter-tag"],
    delay: "02:00:00",
    sequence: [{ action: "probe.record" }],
  });
  const row = panel.locator("article.job").filter({ hasText: name });
  const select = panel.locator('select[aria-label="Filter by tag"]');
  await select.selectOption("only-filter-tag");
  await expect(row).toBeVisible();
  await command(page, "update", { job_id: job.id, tags: ["first-in-list", "only-filter-tag"] });
  await expect(select.locator('option[value="first-in-list"]')).toHaveCount(1);
  await expect(select).toHaveValue("only-filter-tag");
  await command(page, "update", { job_id: job.id, tags: [] });
  await expect(select.locator('option[value="only-filter-tag"]')).toHaveCount(0);
  await expect(select).toHaveValue("");
  await expect(row).toBeVisible();
});

test(
  "open tab recovers the missed snapshot and live events after HA restarts",
  { tag: "@offline" },
  async ({ panel, page, server }) => {
    test.setTimeout(150_000);
    await page.evaluate(() => {
      window.restartCheck = "same page";
    });
    await expect.poll(() => panel.evaluate((element) => element.nativeReady)).toBe(true);
    await panel.locator(".create-actions button.primary").click();
    const editor = panel.locator(".editor-dialog");
    const restore = panel.getByRole("button", { name: "Restore draft" });
    await editor.locator("[name=name]").fill("Interrupted draft");
    await editor.locator(".action-editor .editor-mode-toggle").click();
    await editor.locator("[name=yaml]").fill("action: probe.record\ndata: {unfinished: ");
    await editor.locator(".developer-options summary").click();
    await editor.locator("[name=job_key]").fill("offline-key");
    await editor.locator("[name=conflict_mode]").selectOption("keep_all");
    await editor.locator("[name=tags]").fill("one, two");
    await page.waitForLoadState("networkidle");
    await page.context().setOffline(true);
    try {
      await server.restart();
    } finally {
      await page.context().setOffline(false);
    }
    await expect(panel.locator("article.job").filter({ hasText: "Added while offline" })).toHaveCount(1, {
      timeout: 75_000,
    });
    expect(await page.evaluate(() => window.restartCheck)).toBe("same page");
    // Some shells keep the element and others recreate it on reconnect.
    await expect(restore.or(editor)).toBeVisible();
    if (await restore.isVisible()) await restore.click();
    await expect(editor.locator("[name=name]")).toHaveValue("Interrupted draft");
    await expect(editor.locator("[name=yaml]")).toHaveValue("action: probe.record\ndata: {unfinished: ");
    await expect(editor.locator("[name=job_key]")).toHaveValue("offline-key");
    await expect(editor.locator("[name=conflict_mode]")).toHaveValue("keep_all");
    await expect(editor.locator("[name=tags]")).toHaveValue("one, two");
    await editor.locator("[name=yaml]").fill("action: probe.record");
    await editor.locator(".editor-footer button.primary").click();
    await expect(editor).toHaveCount(0);
    await expect(panel.locator("article.job").filter({ hasText: "Interrupted draft" })).toHaveCount(1);
    await command(page, "create", {
      name: "Live after restart",
      delay: "00:20:00",
      sequence: { action: "probe.record" },
    });
    await expect(panel.locator("article.job").filter({ hasText: "Live after restart" })).toHaveCount(1);
  },
);
