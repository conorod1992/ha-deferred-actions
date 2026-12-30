import { test, expect, command } from "./fixtures.mjs";

async function open(panel, page, name, operation = "Edit", overrides = {}) {
  const { job } = await command(page, "create", {
    name,
    job_key: name,
    description: "Original description",
    execute_at: "2032-07-07T10:15:56Z",
    valid_until: "2032-07-07T11:10:46Z",
    sequence: [{ action: "switch.turn_off", target: { entity_id: "switch.heater" } }],
    ...overrides,
  });
  const row = panel.locator("article.job").filter({ hasText: name });
  await row.getByTitle("More actions").click();
  await row.getByRole("button", { name: operation, exact: true }).click();
  return job;
}

test("duplicate uses the HA clock, checks DST and keeps the validity window", async ({ panel, page }) => {
  const job = await open(panel, page, "Copy absolute", "Duplicate");
  const dialog = panel.locator("form.dialog.small");
  await dialog.getByRole("button", { name: "At a date and time" }).click();
  await dialog.locator("[name=date]").fill("2032-10-31");
  await dialog.locator("[name=time]").fill("01:30");
  await dialog.locator("button.primary").click();
  await expect(dialog.getByRole("alert")).toContainText("occurs twice");
  await dialog.locator("[name=date]").fill("2032-07-08");
  await dialog.locator("[name=time]").fill("11:30");
  await dialog.locator("button.primary").click();
  await expect(dialog).toHaveCount(0);
  const copy = (await command(page, "get", { name: job.name + " (copy)" })).job;
  expect(copy.execute_at).toBe("2032-07-08T10:30:00Z");
  expect(Date.parse(copy.valid_until) - Date.parse(copy.execute_at))
    .toBe(Date.parse(job.valid_until) - Date.parse(job.execute_at));
});

test("change HA-local schedule and expiry and clear metadata in a single save", async ({ panel, page }) => {
  const job = await open(panel, page, "Atomic schedule");
  const editor = panel.locator(".editor-dialog");
  await expect(editor.locator("[name=execute_at]")).toHaveValue("2032-07-07T11:15");
  await editor.locator("[name=execute_at]").fill("2032-07-08T11:30");
  const options = editor
    .locator("details")
    .filter({ has: panel.page().locator("textarea[name=description]") })
    .first();
  if (!(await options.evaluate((element) => element.open))) await options.locator("summary").first().click();
  await editor.locator("textarea[name=description]").fill("");
  await editor.locator("[name=valid_until]").fill("2032-07-08T12:15");
  await editor.locator(".developer-options summary").click();
  await editor.locator("[name=job_key]").fill("");
  await editor.locator("button.primary").click();
  await expect(editor).toHaveCount(0);
  const updated = (await command(page, "get", { job_id: job.id })).job;
  expect(updated.revision).toBe(job.revision + 1);
  expect(updated.execute_at).toBe("2032-07-08T10:30:00Z");
  expect(updated.valid_until).toBe("2032-07-08T11:15:00Z");
  expect(updated.job_key ?? null).toBeNull();
  expect(updated.description ?? null).toBeNull();
});

test("show structured save errors in the dialog while keeping the draft", async ({ panel, page }) => {
  const job = await open(panel, page, "Invalid cutoff");
  const editor = panel.locator(".editor-dialog");
  await editor.locator("input[name=name]").fill("Unsaved work");
  await editor.locator("[name=execute_at]").fill("2032-07-10T11:30");
  await editor.locator("button.primary").click();
  const alert = editor.getByRole("alert");
  await expect(alert).toContainText("Don’t run after");
  await expect(alert).toBeInViewport();
  await expect(alert.locator("code")).toBeVisible();
  await expect(alert.locator("code")).toContainText("valid_until");
  await expect(alert).not.toContainText("[object Object]");
  await expect(editor.locator("input[name=name]")).toHaveValue("Unsaved work");
  expect((await command(page, "get", { job_id: job.id })).job.revision).toBe(job.revision);
  await editor.locator("[name=execute_at]").fill("2032-07-07T11:15");
  await editor.locator("button.primary").click();
  await expect(editor).toHaveCount(0);
  const saved = (await command(page, "get", { job_id: job.id })).job;
  expect(saved.name).toBe("Unsaved work");
  expect(saved.execute_at).toBe(job.execute_at);
  expect(saved.valid_until).toBe(job.valid_until);
});

test("a remounted visual draft retains its original revision after a concurrent edit", async ({ panel, page }) => {
  const job = await open(panel, page, "Remount stale");
  const editor = panel.locator(".editor-dialog");
  await editor.locator("input[name=name]").fill("Pending rename");
  await editor.locator("[name=execute_at]").fill("2032-07-07T11:30");
  await panel.evaluate((element) => {
    const replacement = document.createElement(element.localName);
    replacement.hass = element.hass;
    replacement.narrow = element.narrow;
    element.replaceWith(replacement);
  });
  await command(page, "update", { job_id: job.id, name: "Changed in another tab" });
  await panel.getByRole("button", { name: "Restore draft" }).click();
  await expect(editor.locator("input[name=name]")).toHaveValue("Pending rename");
  await expect(editor.locator("[name=execute_at]")).toHaveValue("2032-07-07T11:30");
  await expect(editor.locator(".action-editor ha-automation-action").first()).toBeVisible();
  await editor.locator("button.primary").click();
  await expect(editor.getByRole("alert")).toContainText("changed elsewhere");
  expect((await command(page, "get", { job_id: job.id })).job.name).toBe("Changed in another tab");
});

test("stale draft cannot replace a concurrent edit", async ({ panel, page }) => {
  const job = await open(panel, page, "Race two edits");
  const editor = panel.locator(".editor-dialog");
  await editor.locator("input[name=name]").fill("Second edit");
  await command(page, "update", { job_id: job.id, name: "First edit" });
  await editor.locator("button.primary").click();
  await expect(editor.getByRole("alert")).toContainText("changed elsewhere");
  await expect(editor.locator("input[name=name]")).toHaveValue("Second edit");
  expect((await command(page, "get", { job_id: job.id })).job.name).toBe("First edit");
});

test("reschedule starts at the configured HA time and rejects a repeated hour", async ({ panel, page }) => {
  await open(panel, page, "Reschedule test", "Reschedule");
  const dialog = panel.locator("form.dialog.small");
  await expect(dialog.locator("[name=date]")).toHaveValue("2032-07-07");
  await expect(dialog.locator("[name=time]")).toHaveValue("11:15");
  await dialog.locator("[name=date]").fill("2032-10-31");
  await dialog.locator("[name=time]").fill("01:30");
  await dialog.locator("button.primary").click();
  await expect(dialog.getByRole("alert")).toContainText("occurs twice");
  await dialog.locator("[name=time]").fill("10:30");
  await dialog.locator("button.primary").click();
  await expect(dialog.getByRole("alert")).toContainText("Don’t run after");
  await expect(dialog.locator("[name=time]")).toHaveValue("10:30");
});

test("applying an untouched reschedule preserves the exact DST fold and revision", async ({ panel, page }) => {
  const job = await open(panel, page, "Preserve DST fold", "Reschedule", {
    execute_at: "2032-10-31T01:30:25.123456Z",
    valid_until: null,
  });
  const dialog = panel.locator("form.dialog.small");
  await expect(dialog.locator("[name=time]")).toHaveValue("01:30");
  await dialog.locator("button.primary").click();
  await expect(dialog).toHaveCount(0);
  const updated = (await command(page, "get", { job_id: job.id })).job;
  expect(updated.execute_at).toBe(job.execute_at);
  expect(updated.revision).toBe(job.revision);
});

test("renaming preserves API metadata, conditions and a fractional grace period", async ({ panel, page }) => {
  const job = await open(panel, page, "Metadata round trip", "Edit", {
    tags: ["rooms, hall", " Heating "],
    job_key: " exact key ",
    description: "First line\r\nSecond line",
    conditions: [{ condition: "state", entity_id: "switch.heater", state: "off" }],
    condition_failure: "fail",
    overdue_policy: "execute_within_grace",
    overdue_grace: { seconds: 90 },
  });
  const editor = panel.locator(".editor-dialog");
  await expect(editor.locator("[name=overdue_policy]")).toHaveValue("execute_within_grace");
  await expect(editor.locator("[name=condition_failure]")).toHaveValue("fail");
  await expect(editor.locator("[name=overdue_grace_minutes]")).toHaveValue("1.5");
  await editor.locator("[name=name]").fill("New name only");
  await editor.locator("button.primary").click();
  await expect(editor).toHaveCount(0);
  const updated = (await command(page, "get", { job_id: job.id })).job;
  expect(updated.name).toBe("New name only");
  expect(updated.revision).toBe(job.revision + 1);
  for (const field of ["tags", "job_key", "description", "condition_failure", "overdue_policy", "overdue_grace", "conditions", "sequence"]) {
    expect(updated[field], field).toEqual(job[field]);
  }
});

test("renaming in YAML mode preserves an exact integer beyond browser precision", async ({ panel, page, server }) => {
  // Use raw JSON on both sides. Parsing the identifier with JS would
  // round it before either the fixture or this assertion could catch it.
  const call = async (operation, data) => {
    const response = await page.request.post(
      server.current.url + "/api/services/deferred_actions/" + operation + "?return_response",
      {
        headers: {
          Authorization: "Bearer " + server.current.tokens.admin,
          "Content-Type": "application/json",
        },
        data,
      },
    );
    expect(response.status()).toBe(200);
    return response.text();
  };
  const raw = await call("create", JSON.stringify({
    name: "Long identifier",
    delay: "01:00:00",
    sequence: [{ action: "probe.record", data: { external_id: "EXACT" } }],
  }).replace('"EXACT"', "9007199254740993"));
  expect(raw).toContain("9007199254740993");
  const { id, revision } = JSON.parse(raw).service_response.job;
  const row = panel.locator("article.job").filter({ hasText: "Long identifier" });
  await row.getByTitle("More actions").click();
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const editor = panel.locator(".editor-dialog");
  await expect(editor.getByText("Some large numbers", { exact: false })).toBeVisible();
  await editor.locator(".action-editor .editor-mode-toggle").click();
  await expect(editor.locator("[name=yaml]")).toBeVisible();
  await editor.locator("input[name=name]").fill("Same identifier");
  await editor.locator("button.primary").click();
  await expect(editor).toHaveCount(0);
  const updated = await call("get", JSON.stringify({ job_id: id }));
  expect(updated).toContain("9007199254740993");
  expect(JSON.parse(updated).service_response.job).toMatchObject({ name: "Same identifier", revision: revision + 1 });
});
