import { test, expect, command } from "./fixtures.mjs";

// HA 2025.12 presents a dialog with list items and text chips. Other HA
// releases expose options and named buttons. Assert the selected label
// inside the actual picker, then verify the saved IDs and service effects.
const targetOption = (page, label) =>
  page
    .getByRole("option", { name: label })
    // Supporting text may also mention the area of a device or entity.
    .or(
      page.getByRole("dialog", { name: "Select option" }).locator('[slot="headline"]').filter({ hasText: label }),
    )
    .first();

const selectedLabel = (picker, label) =>
  picker.getByRole("button", { name: label }).or(picker.getByText(label)).first();

async function checkConflictDefault(panel, page, key) {
  await command(page, "create", {
    name: "Existing " + key, job_key: key, delay: "01:00:00", sequence: { action: "probe.record" },
  });
  const editor = panel.locator(".editor-dialog");
  await editor.locator(".developer-options summary").click();
  await editor.locator("[name=job_key]").fill(key);
  const mode = editor.locator("[name=conflict_mode]");
  await expect(mode).toHaveValue("");
  await expect(mode.locator("option:checked")).toContainText("Do not create");
  await editor.locator(".editor-footer button.primary").click();
  const alert = editor.getByRole("alert");
  await expect(alert).toContainText(/already uses|already exists/i);
  await expect(alert.locator("code")).toBeInViewport();
  await expect(editor.locator("[name=job_key]")).toHaveValue(key);
  await mode.selectOption("keep_all");
}

test("native action and condition editors preserve nested YAML and targets", async ({ panel, page }) => {
  const name = "Nested heating schedule";
  const { job } = await command(page, "create", {
    name,
    delay: "00:20:00",
    sequence: [
      { action: "switch.turn_off", target: { entity_id: "switch.heater" } },
      {
        choose: [
          {
            conditions: [{ condition: "template", value_template: "{{ true }}" }],
            sequence: [{ action: "probe.record", data: { custom: { future: ["0012", "{{ 2 + 3 }}"] } } }],
          },
        ],
      },
    ],
    conditions: [{ condition: "time", after: "21:30:00", before: "08:30:00" }],
  });
  const row = panel.locator("article.job").filter({ hasText: name });
  await row.getByTitle("More actions").click();
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  const actions = panel.locator(".action-editor");
  const conditions = panel.locator(".conditions-editor");
  await expect(actions.locator("ha-automation-action").first()).toBeVisible();
  await conditions.locator("summary").click();
  await expect(conditions.locator("ha-automation-condition").first()).toBeVisible();
  await actions.locator("ha-automation-action-row").first().getByRole("heading").first().click();
  const saved = actions.locator("ha-target-picker").first();
  await expect(saved).toBeVisible();
  await expect(selectedLabel(saved, /Heater relay/)).toBeVisible();
  for (const section of [actions, conditions]) {
    await section.locator(".editor-mode-toggle").click();
    await expect(section.locator("textarea.yaml")).toBeVisible();
    await section.locator(".editor-mode-toggle").click();
  }
  await panel.locator("input[name=name]").fill(name + " edited");
  await panel.locator(".editor-footer button.primary").click();
  await expect(panel.locator(".editor-dialog")).toHaveCount(0);
  const updated = (await command(page, "get", { job_id: job.id })).job;
  expect(updated.sequence).toEqual(job.sequence);
  expect(updated.conditions).toEqual(job.conditions);
});

for (const combined of [false, true]) {
  test("confirm and execute a " + (combined ? "combined timer" : "valve timer"), async ({ panel, page }) => {
    const name = combined ? "Mixed relay and helper" : "Garden watering";
    const entities = combined ? ["input_boolean.paired", "switch.heater"] : ["valve.garden"];
    await panel.locator(".create-actions button").first().click();
    await panel.locator("input[name=name]").fill(name);
    await panel.locator(".run-target ha-selector").evaluate((field, ids) => {
      field.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { entity_id: ids } } }));
    }, entities);
    const start = panel.getByLabel("Start action", { exact: true });
    const end = panel.getByLabel("End action", { exact: true });
    await expect(start).toBeEnabled();
    await expect(start).toHaveValue("");
    await expect(start.locator("option")).toHaveCount(2);
    await start.selectOption(combined ? "combined.turn_on" : "valve.open_valve");
    await expect(end).toHaveValue(combined ? "combined.turn_off" : "valve.close_valve");
    await expect(panel.locator(".run-target")).toContainText(
      combined ? "already on" : "Automatic recovery is unavailable",
    );
    await panel.getByLabel("Duration", { exact: true }).fill("1");
    const summary = panel.locator(".editor-footer-preview");
    await expect(summary).toContainText(combined
      ? "Turn on the selected devices, then turn them off after 1 minute."
      : "Open Garden valve, then close Garden valve after 1 minute.");
    await expect(summary).not.toContainText("combined.");
    await expect(panel.locator(".timeline")).toContainText("After 1 minute");
    await panel.locator(".editor-footer button.primary").click();
    await expect(panel.locator(".editor-dialog")).toHaveCount(0);
    await expect(panel.locator("article.job").filter({ hasText: name })).toContainText(
      combined ? "Turn off the selected devices" : "Close Garden valve",
    );
    const states = () => panel.evaluate((element, ids) => ids.map((id) => element.hass.states[id].state), entities);
    await expect.poll(states).toEqual(combined ? ["on", "on"] : ["open"]);
    const job = (await command(page, "get", { name })).job;
    expect(job.sequence.flatMap((step) => step.target.entity_id).sort()).toEqual(entities);
    await command(page, "execute_now", { job_id: job.id });
    await expect.poll(states).toEqual(combined ? ["off", "off"] : ["closed"]);
  });
}

for (const kind of ["device", "area", "entity"]) {
  test("run_for uses a registered " + kind + " from a cold visit", async ({ panel, page }) => {
    const name = "Timed heater by " + kind;
    await panel.locator(".create-actions button").first().click();
    await panel.locator("input[name=name]").fill(name);
    const start = panel.locator("select[aria-label='Start action']");
    const end = panel.locator("select[aria-label='End action']");
    await expect(start).toBeDisabled();
    await expect(start).toHaveValue("");
    await expect(end).toHaveValue("");
    const target = panel.locator(".run-target ha-target-picker");
    await expect(target).toBeVisible();
    const legacy = target.locator("." + kind + "_id.add");
    if (await legacy.count()) await legacy.click();
    else
      await target
        .getByRole("button", { name: /add target/i })
        .first()
        .click();
    const label = { device: /^Kitchen heater/, area: /^Kitchen(?! heater)/, entity: /^Heater relay/ }[kind];
    const search = page
      .locator(
        "ha-device-picker input:visible, ha-entity-picker input:visible, ha-area-floor-picker input:visible, ha-generic-picker input:visible, ha-picker-combo-box input:visible",
      )
      .first();
    if (await search.isVisible()) await search.fill(kind === "entity" ? "Heater relay" : "Kitchen");
    const option = targetOption(page, label);
    await expect(option).toBeVisible();
    await option.click();
    await expect(selectedLabel(target, label)).toBeVisible();
    await expect(start).toHaveValue("switch.turn_on");
    await expect(end).toHaveValue("switch.turn_off");
    await expect(start.locator("option")).toHaveCount(3);
    await expect(start).not.toContainText("light.turn_on");
    // Older HA versions do not have a native exclusion picker.
    const exclude = target.getByRole("button", { name: "Exclude target", exact: true });
    if (kind === "area" && await exclude.count()) {
      await exclude.click();
      await targetOption(page, /^Heater relay/).click();
      await expect(panel.locator(".run-target").getByRole("alert")).toContainText("No matching action pair");
      await expect(start).toBeDisabled();
      await expect(end).toHaveValue("");
      await target.getByRole("button", { name: "Remove exclusion" }).click();
      await expect(start).toHaveValue("switch.turn_on");
      await expect(end).toHaveValue("switch.turn_off");
    }
    await start.selectOption("switch.turn_off");
    await expect(end).toHaveValue("switch.turn_on");
    await start.selectOption("switch.turn_on");
    await expect(end).toHaveValue("switch.turn_off");
    await expect
      .poll(() => panel.evaluate((element, key) => Boolean(element.runForTarget[key]?.length), kind + "_id"))
      .toBe(true);
    const selection = { device: "Kitchen heater", area: "Kitchen", entity: "Heater relay" }[kind];
    await expect(panel.locator(".timeline strong")).toHaveText([
      "Turn on " + selection, "Turn off " + selection,
    ]);
    if (kind === "entity") {
      await panel.locator(".run-for-editor [name=overdue_policy]").selectOption("execute");
      await checkConflictDefault(panel, page, "paired-key");
      await expect.poll(() => panel.evaluate((element) => element.hass.states["switch.heater"].state)).toBe("off");
    }
    await panel.locator(".editor-footer button.primary").click();
    await expect(panel.locator(".editor-dialog")).toHaveCount(0);
    const job = (await command(page, "get", { name })).job;
    expect(job.sequence[0].target.entity_id).toEqual(["switch.heater"]);
    expect(job.effective_overdue_policy).toBe(kind === "entity" ? "execute" : "execute_within_grace");
    const state = () => panel.evaluate((element) => element.hass.states["switch.heater"].state);
    await expect.poll(state).toBe("on");
    await command(page, "execute_now", { job_id: job.id });
    await expect.poll(state).toBe("off");
  });
}

test("add actions and conditions using the native editors", async ({ panel, page }) => {
  await panel.locator(".create-actions button.primary").click();
  const actions = panel.locator(".action-editor");
  await panel.locator("input[name=name]").fill("Visual switch");
  await actions
    .getByRole("button", { name: /add action/i })
    .first()
    .click();
  const input = page
    .getByPlaceholder("Search", { exact: true })
    .or(page.getByRole("textbox", { name: /^Search(?: actions?)?$/i }))
    .first();
  await input.fill("turn off");
  const pick = page
    .getByRole("button", { name: /^Turn off switch Turns off/ })
    .or(page.getByText("Turns a switch off.", { exact: true }));
  await pick.first().click();
  const target = actions.locator("ha-target-picker").first();
  await expect(target).toBeVisible();
  await panel.locator(".editor-footer button.primary").click();
  const alert = panel.locator(".editor-dialog").getByRole("alert");
  await expect(alert).toContainText(/choose a target for switch.turn_off/i);
  await expect(alert.locator("code")).toBeInViewport();
  await expect(panel.locator("input[name=name]")).toHaveValue("Visual switch");
  await alert.getByRole("button", { name: "Dismiss error" }).click();
  const legacy = target.locator(".entity_id.add");
  if (await legacy.count()) await legacy.click();
  else
    await target
      .getByRole("button", { name: /add target/i })
      .first()
      .click();
  await targetOption(page, /^Heater relay/).click();
  await expect(selectedLabel(target, /Heater relay/)).toBeVisible();
  const conditions = panel.locator(".conditions-editor");
  await conditions.locator("summary").click();
  await conditions
    .getByRole("button", { name: /add condition/i })
    .first()
    .click();
  await page
    .getByPlaceholder("Search", { exact: true })
    .or(page.getByRole("textbox", { name: /^Search(?: conditions?)?$/i }))
    .first()
    .fill("time");
  await page
    .getByText(/(?:Tests if|If) the current time is before or after a specified time/)
    .first()
    .click();
  await expect(conditions.locator("ha-automation-condition-row")).toBeVisible();
  await conditions.locator(".editor-mode-toggle").click();
  await expect(conditions.locator("textarea.yaml")).toHaveValue(/condition: time/);
  await conditions.locator("textarea.yaml").fill('- condition: time\n  after: "00:00:00"');
  await conditions.locator(".editor-mode-toggle").click();
  await panel.locator(".editor-footer button.primary").click();
  await expect(panel.locator(".editor-dialog")).toHaveCount(0);
  const job = (await command(page, "get", { name: "Visual switch" })).job;
  expect(job.sequence[0].action ?? job.sequence[0].service).toBe("switch.turn_off");
  expect([job.sequence[0].target.entity_id].flat()).toEqual(["switch.heater"]);
  expect(job.conditions[0]).toMatchObject({ condition: "time", after: "00:00:00" });
});

test("YAML fallback can pick a target without the HA editor library", async ({ panel, page }) => {
  await expect.poll(() => panel.evaluate((element) => element.nativeReady)).toBe(true);
  await panel.evaluate((element) => {
    element.nativeReady = false;
    // Keep the automatic open retry offline until a draft exists.
    element.prepareEditors = async () => {};
  });
  await panel.locator(".create-actions button.primary").click();
  await panel.locator("input[name=name]").fill("Fallback");
  await panel.locator("textarea[name=yaml]").fill("action: switch.turn_off");
  await panel.getByText("Choose action targets").click();
  await panel.locator(".fallback-target select").first().selectOption("switch.heater");
  await expect(panel.locator("textarea[name=yaml]")).toHaveValue(/switch.heater/);
  const draft = await panel.locator("textarea[name=yaml]").inputValue();
  await panel.evaluate((element) => { delete element.prepareEditors; });
  await panel.getByRole("button", { name: "Retry visual editor" }).click();
  await expect.poll(() => panel.evaluate((element) => element.nativeReady)).toBe(true);
  await expect(panel.locator("textarea[name=yaml]")).toHaveValue(draft);
  await checkConflictDefault(panel, page, "normal-key");
  await panel.locator(".editor-footer button.primary").click();
  await expect(panel.locator(".editor-dialog")).toHaveCount(0);
  expect((await command(page, "get", { name: "Fallback" })).job.sequence[0].target.entity_id).toEqual([
    "switch.heater",
  ]);
});
