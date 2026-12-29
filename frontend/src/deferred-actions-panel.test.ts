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
        return ({ date: "2031-02-01", time: "12:00", minutes: "15" } as Record<string, string>)[name];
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
