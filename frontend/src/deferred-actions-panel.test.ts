import { beforeAll, describe, expect, it, vi } from "vitest";
import type { DeferredJob, HomeAssistant } from "./types";

let DeferredActionsPanel: typeof import("./deferred-actions-panel").DeferredActionsPanel;

beforeAll(async () => {
  Object.assign(globalThis, {
    HTMLElement: class {},
    customElements: { define: () => undefined },
  });
  ({ DeferredActionsPanel } = await import("./deferred-actions-panel"));
});

describe("editor preview", () => {
  it.each([
    ["combined.turn_on", "combined.turn_off", 1, "minute", "Turn on the selected devices, then turn them off"],
    ["valve.open_valve", "valve.close_valve", 2, "minutes", "Open Garden tap, then close Garden tap"],
    ["climate.turn_on", "climate.turn_off", 1, "hour", "Turn on Office thermostat, then turn off Office thermostat"],
    ["vacuum.start", "vacuum.stop", 3, "seconds", "Start Robot, then stop Robot"],
  ] as const)("describes %s and its scheduled end", (start, end, value, unit, expected) => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const entity = start.split(".")[0] + ".device";
    const name = start.startsWith("valve.") ? "Garden tap" : start.startsWith("vacuum.") ? "Robot" : "Office thermostat";
    Object.assign(panel, {
      hass: { states: { [entity]: { attributes: { friendly_name: name } } } },
      creationKind: "run_for", runForStart: start, runForEnd: end,
      runForPairs: [{ start, end, entities: [entity], combined: start.startsWith("combined.") }],
      previewDelay: value, previewUnit: unit.endsWith("s") ? unit : unit + "s",
      editor: { mode: "visual" },
    });
    expect((panel.editorPreview as () => string)()).toBe(`Now: ${expected} after ${value} ${unit}.`);
  });

  it("uses a friendly valve name only when available", () => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    const job = { sequence: [{ action: "valve.close_valve", target: { entity_id: ["valve.tap"] } }], action_summary: "Close Tap" };
    const label = panel.jobActionLabel as (job: unknown) => string;
    panel.hass = { states: { "valve.tap": { attributes: { friendly_name: "Garden tap" } } } };
    expect(label.call(panel, job)).toBe("Close Garden tap");
    panel.hass = { states: {} };
    expect(label.call(panel, job)).toBe("Close Tap");
  });

  it("uses an existing job's current unsaved visual action and condition edits", () => {
    const job = {
      sequence: [{ action: "light.turn_on" }],
      conditions: [],
      condition_failure: "skip",
      execute_at: "2026-01-01T12:00:00Z",
    } as unknown as DeferredJob;
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    panel.hass = { config: { time_zone: "UTC" } } as HomeAssistant;
    (panel.openEditor as (value: DeferredJob) => void)(job);
    panel.visualActions = ([{ action: "light.turn_off" }]);
    panel.visualConditions = [{ condition: "state", entity_id: "binary_sensor.home", state: "on" }];
    panel.conditionFailure = "fail";

    const preview = (panel.editorPreview as (value: DeferredJob) => string)(job);
    expect(preview).toContain("Run light.turn_off");
    expect(preview).not.toContain("Run light.turn_on");
    expect(preview).toContain("Conditions are checked at run time; if unmet, the job fails.");
  });

  it("keeps compact section summaries in sync with editor state", () => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    panel.hass = { config: { time_zone: "UTC" } } as HomeAssistant;
    (panel.openEditor as () => void)();

    expect((panel.editorScheduleStatus as () => string)()).toBe("In 20 minutes");
    expect((panel.editorActionStatus as () => string)()).toBe("0 actions");
    expect((panel.editorConditionCount as () => number | undefined)()).toBe(0);

    panel.previewDelay = 1;
    panel.previewUnit = "hours";
    panel.visualActions = ([
      { action: "light.turn_on" },
      { action: "light.turn_off" },
    ]);
    panel.visualConditions = [{ condition: "state", entity_id: "binary_sensor.home", state: "on" }];

    expect((panel.editorScheduleStatus as () => string)()).toBe("In 1 hour");
    expect((panel.editorActionStatus as () => string)()).toBe("2 actions");
    expect((panel.editorConditionCount as () => number | undefined)()).toBe(1);

    panel.conditionMode = "yaml";
    panel.conditionsYaml = "[";
    expect((panel.editorConditionCount as () => number | undefined)()).toBeUndefined();
  });
});

describe("run_for suggestions", () => {
  const heater = { start: "switch.turn_on", end: "switch.turn_off", entities: ["switch.heater"] };
  const lamp = { start: "light.turn_on", end: "light.turn_off", entities: ["light.desk"] };
  const lock = { start: "lock.unlock", end: "lock.lock", entities: ["lock.front"] };
  const picker = (callWS: ReturnType<typeof vi.fn>) => {
    const panel = new DeferredActionsPanel() as unknown as {
      hass: unknown;
      selectRunForTarget: (target: object) => Promise<void>;
      runForStart: string;
      runForEnd: string;
      checkingTarget: boolean;
      chosenPair?: { start: string; end: string };
    };
    panel.hass = { callWS };
    return panel;
  };

  it("discards stale suggestions and never treats exclusions as a target", async () => {
    let finish!: (value: unknown) => void;
    const callWS = vi.fn().mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }))
      .mockResolvedValueOnce([heater]);
    const panel = picker(callWS);
    const pending = panel.selectRunForTarget({ entity_id: "light.desk" });
    await panel.selectRunForTarget({ entity_id: "switch.heater" });
    finish([lamp]);
    await pending;
    expect(panel.runForStart).toBe(heater.start);
    expect(panel.runForEnd).toBe(heater.end);
    expect(panel.checkingTarget).toBe(false);
    await panel.selectRunForTarget({ entity_id: [], exclude: { entity_id: ["switch.heater"] } });
    expect(panel.runForStart).toBe("");
    expect(callWS).toHaveBeenCalledTimes(2);
  });

  it("requires a fresh explicit choice for consequential pairs and only offers the planned end", async () => {
    const valve = { start: "valve.open_valve", end: "valve.close_valve", entities: ["valve.tap"], explicit: true };
    const panel = picker(vi.fn().mockResolvedValue([valve]));
    panel.chosenPair = { start: valve.start, end: valve.end };
    await panel.selectRunForTarget({ entity_id: "valve.tap" });
    expect(panel.runForStart).toBe("");
    expect(panel.runForEnd).toBe("");
  });

  it("keeps compatible explicit choices and leaves ambiguous or access actions unselected", async () => {
    const panel = picker(vi.fn().mockResolvedValueOnce([heater, lamp])
      .mockResolvedValueOnce([heater, lamp]).mockResolvedValueOnce([lock]));
    await panel.selectRunForTarget({ area_id: "office" });
    expect(panel.runForStart).toBe("");
    panel.chosenPair = { start: lamp.end, end: lamp.start };
    await panel.selectRunForTarget({ area_id: "studio" });
    expect(panel.runForStart).toBe(lamp.end);
    expect(panel.runForEnd).toBe(lamp.start);
    await panel.selectRunForTarget({ entity_id: "lock.front" });
    expect(panel.runForStart).toBe("");
    expect(panel.runForEnd).toBe("");
  });
});

it("keeps drafts private to the original administrator, expires them and never restores a pending save", () => {
  vi.useFakeTimers();
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("FormData", class { has() { return false; } });
  const instance = (id: string, is_admin = true) => {
    const panel = new DeferredActionsPanel() as unknown as {
      hass: unknown;
      openEditor: () => void;
      rememberDraft: () => void;
      checkForDraft: () => void;
      restoreDraft: () => void;
      recoverable: boolean;
      saving: boolean;
      editor?: object;
    };
    panel.hass = { user: { id, is_admin } };
    Object.defineProperty(panel, "shadowRoot", { value: { querySelector: () => ({}) } });
    return panel;
  };
  try {
    const original = instance("admin");
    original.openEditor();
    for (const other of [instance("admin", false), instance("different")]) {
      original.rememberDraft();
      other.checkForDraft();
      expect(other.recoverable).toBe(false);
      other.restoreDraft();
      expect(other.editor).toBeUndefined();
    }
    original.rememberDraft();
    const restored = instance("admin");
    restored.checkForDraft();
    expect(restored.recoverable).toBe(true);
    vi.advanceTimersByTime(31 * 60_000);
    restored.restoreDraft();
    expect(restored.editor).toBeUndefined();
    original.saving = true;
    original.rememberDraft();
    restored.checkForDraft();
    expect(restored.recoverable).toBe(false);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

// A closed dialog can outlive the browser request when a service is slow.
it.each(["success", "failure"])("keeps a new draft independent of a late save %s", async (outcome) => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  vi.stubGlobal("FormData", class {
    get(name: string) {
      return ({ name: "First", delay_value: "20", delay_unit: "minutes" } as Record<string, string>)[name];
    }
  });
  try {
    let finish!: () => void;
    const pending = new Promise<void>((resolve, reject) => {
      finish = () => outcome === "success" ? resolve() : reject(new Error("First save failed"));
    });
    const callWS = vi.fn(() => pending);
    panel.hass = { config: { time_zone: "UTC" }, callWS };
    const open = panel.openEditor as () => void;
    const submit = () => (panel.saveEditor as (event: unknown) => Promise<void>)({
      preventDefault: () => undefined, currentTarget: {},
    });
    open.call(panel);
    panel.visualActions = [{ action: "probe.first" }];
    const first = submit();
    const duplicate = submit();
    expect(callWS).toHaveBeenCalledOnce();
    panel.editor = undefined;
    open.call(panel);
    const draft = panel.editor;
    expect(panel.saving).toBe(false);
    panel.visualActions = [{ action: "probe.second" }];
    let saved!: () => void;
    callWS.mockImplementationOnce(() => new Promise<void>((resolve) => { saved = resolve; }));
    const second = submit();
    expect(callWS).toHaveBeenCalledTimes(2);
    finish();
    await Promise.all([first, duplicate]);
    expect(panel.editor).toBe(draft);
    expect(panel.saving).toBe(true);
    expect(panel.error).toBeUndefined();
    saved();
    await second;
    expect(panel.editor).toBeUndefined();
    expect(panel.saving).toBe(false);
    if (outcome === "failure") expect(panel.backgroundError).toBeDefined();
  } finally {
    vi.unstubAllGlobals();
  }
});

it.each(["reschedule", "duplicate", "snooze", "extend"])(
  "keeps the %s form open after repeated submission and a rejected request", async (kind) => {
    const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
    vi.stubGlobal("FormData", class {
      get(name: string) {
        return ({ date: "2031-02-01", time: "12:00", minutes: "15",
          delay_value: "2", delay_unit: "days" } as Record<string, string>)[name];
      }
    });
    try {
      let fail!: (reason: unknown) => void;
      const callWS = vi.fn(() => new Promise((_, reject) => { fail = reject; }));
      panel.hass = { config: { time_zone: "UTC" }, callWS };
      const dialog = { kind, job: { id: "job", revision: 1, execute_at: "2031-01-01T10:00:00Z" } };
      panel.quickDialog = dialog;
      const submit = () => (panel.submitQuickDialog as (event: unknown) => Promise<void>)({
        preventDefault: () => undefined, currentTarget: {},
      });
      const first = submit();
      await submit();
      fail({ code: "revision_conflict" });
      await first;
      expect(callWS).toHaveBeenCalledOnce();
      expect(panel.quickDialog).toBe(dialog);
      expect(panel.error).toContain("changed elsewhere");
      expect(panel.backgroundError).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

it.each(["action", "condition"])("can rename a saved job with a large %s integer in YAML mode", async (kind) => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  vi.stubGlobal("FormData", class {
    get(name: string) { return name === "name" ? "New title" : ""; }
  });
  try {
    const callWS = vi.fn(async () => ({}));
    panel.hass = { config: { time_zone: "UTC" }, callWS };
    const external = Number("9007199254740993");
    const job = {
      id: "original", revision: 3, name: "Original", tags: [], execute_at: "2031-02-01T10:00:00Z",
      sequence: [{ action: "probe.record", data: { id: kind === "action" ? external : "ok" } }],
      conditions: kind === "condition" ? [{ condition: "numeric_state", entity_id: "sensor.meter", above: external }] : [],
      condition_failure: "skip",
    };
    panel.nativeReady = false;
    (panel.openEditor as (value: unknown) => void)(job);
    const submit = () => (panel.saveEditor as (event: unknown) => Promise<void>)({
      preventDefault: () => undefined, currentTarget: {},
    });
    const field = kind === "action" ? "actionYaml" : "conditionsYaml";
    const original = panel[field];
    panel[field] = original + "\n# Editing a field still uses precision checks";
    await submit();
    expect(callWS).not.toHaveBeenCalled();
    expect(panel.error).toContain("precision");
    panel[field] = original;
    await submit();
    expect(callWS).toHaveBeenCalledWith({
      type: "deferred_actions/update", data: { job_id: "original", expected_revision: 3, name: "New title" },
    });
    expect(panel.editor).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});

// HA's picker may keep empty lists for unused selector types.
it.each([
  [{ entity_id: [], device_id: ["control"] }, "Turn off Heating relay"],
  [{ entity_id: [], device_id: [], area_id: "utility" }, "Turn off Utility room"],
  [{ entity_id: ["switch.heat"], area_id: ["utility"] }, "Turn off Radiator and 1 more"],
  [{ entity_id: "switch.not_loaded" }, "Turn off not loaded"],
  [{ entity_id: [], device_id: [] }, "Turn off"],
])("previews the selected run_for targets for %j", (target, label) => {
  const panel = new DeferredActionsPanel() as unknown as Record<string, unknown>;
  panel.hass = {
    devices: { control: { name: "Relay", name_by_user: "Heating relay" } },
    areas: { utility: { name: "Utility room" } },
    states: { "switch.heat": { attributes: { friendly_name: "Radiator" } } },
  } as unknown as HomeAssistant;
  const preview = panel.actionLabel as (action: string, value: unknown) => string;
  expect(preview.call(panel, "switch.turn_off", target)).toBe(label);
});
